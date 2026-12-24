import { useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

// A search belongs to one list entry in this tab, not to its public URL or
// persistent storage. Only an opaque entry key travels with article links.
const entries = new Map()
const entryLimit = 40
const index = () => window.history.state?.idx
const isOrdinaryClick = event => !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
export const isNewsList = pathname => /^\/news\/?$/.test(pathname)
const blank = () => ({ query: '', category: 'all', scroll: 0, focusSlug: null, index: index() })
const remember = (key, entry) => {
  entries.delete(key)
  entries.set(key, { ...entry })
  if (entries.size > entryLimit) entries.delete(entries.keys().next().value)
}

// The caller keys the list by location.key, so a new visit starts clean and a
// history POP is initialized from its exact previous list, before rendering.
export function useNewsList(entryKey, navType) {
  const initial = useRef(navType === 'POP' ? entries.get(entryKey) : undefined)
  const snapshot = useRef(initial.current ? { ...initial.current } : blank())
  const [view, setView] = useState(() => ({ query: snapshot.current.query, category: snapshot.current.category }))
  const update = patch => {
    snapshot.current = { ...snapshot.current, ...patch, focusSlug: null }
    remember(entryKey, snapshot.current)
    setView({ query: snapshot.current.query, category: snapshot.current.category })
  }
  useLayoutEffect(() => {
    const saved = initial.current
    let frame
    const record = () => {
      // A native Back/Forward can restore the next history entry's scroll
      // before React finishes committing the route. Do not overwrite this
      // list's position with another entry's scroll.
      if (!isNewsList(window.location.pathname) || snapshot.current.index !== index()) return
      snapshot.current.scroll = window.scrollY
      remember(entryKey, snapshot.current)
    }
    if (saved) {
      // Cover dimensions are reserved and results mount synchronously. Finish
      // after layout and focus without introducing a second scroll jump.
      window.scrollTo({ top: saved.scroll, behavior: 'instant' })
      frame = requestAnimationFrame(() => {
        window.scrollTo({ top: saved.scroll, behavior: 'instant' })
        if (saved.focusSlug) [...document.querySelectorAll('[data-news-card]')].find(card => card.dataset.newsCard === saved.focusSlug)?.focus({ preventScroll: true })
        record()
      })
    } else {
      if (navType !== 'POP') window.scrollTo({ top: 0, behavior: 'instant' })
      record()
    }
    window.addEventListener('scroll', record, { passive: true })
    return () => {
      window.removeEventListener('scroll', record)
      if (frame) cancelAnimationFrame(frame)
      // Do not sample the new article's clamped scroll position at unmount.
      remember(entryKey, snapshot.current)
    }
  }, [entryKey, navType])

  const rememberClick = (slug, event) => {
    if (!isOrdinaryClick(event)) return
    snapshot.current = { ...snapshot.current, scroll: window.scrollY, focusSlug: slug, index: index() }
    remember(entryKey, snapshot.current)
  }
  return { ...view, update, rememberClick, articleState: { newsReturn: { key: entryKey, hops: 1 } } }
}

function verifiedReturn(state) {
  const source = state?.newsReturn
  const entry = entries.get(source?.key)
  const current = index()
  // If the article is opened directly, reloaded, or the entry has been
  // evicted, fall back to a normal /news link. Never blindly go back.
  if (!entry || !Number.isInteger(entry.index) || !Number.isInteger(current) || !Number.isInteger(source.hops) || source.hops < 1 || source.hops > 80 || current - entry.index !== source.hops) return null
  return source
}

export function useNewsReturn() {
  const { state } = useLocation()
  const navigate = useNavigate()
  const source = verifiedReturn(state)
  const goBack = event => {
    if (!isOrdinaryClick(event)) return
    const valid = verifiedReturn(state)
    if (!valid) return // allow the ordinary Link to /news
    event.preventDefault()
    navigate(-valid.hops)
  }
  return { goBack, relatedState: source && source.hops < 80 ? { newsReturn: { key: source.key, hops: source.hops + 1 } } : undefined }
}
