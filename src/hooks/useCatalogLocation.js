import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType, useSearchParams } from 'react-router-dom'

// Memory is limited to this visit, just like history entries. Query parameters
// make selections shareable and replace() keeps typing out of browser history.
const positions = new Map()
const remember = (key, y) => {
  positions.set(key, y)
  if (positions.size > 80) positions.delete(positions.keys().next().value)
}

export function isCatalog(path) {
  return /^\/(themes|wallpapers)\/?$/.test(path)
}

export function useCatalogLocation() {
  const location = useLocation()
  const navigationType = useNavigationType()
  const [params, setParams] = useSearchParams()
  const initialKey = useRef(location.key)
  const restore = useRef(navigationType === 'POP' ? positions.get(location.key) : undefined)

  useLayoutEffect(() => {
    const key = location.key
    let frame
    const saved = initialKey.current === key ? restore.current : undefined
    const record = () => remember(key, window.scrollY)
    if (saved !== undefined) {
      // The global route handler skips catalog POP; wait until the grid is mounted.
      frame = requestAnimationFrame(() => { window.scrollTo({ top: saved, behavior: 'instant' }); record() })
    } else record()
    window.addEventListener('scroll', record, { passive: true })
    return () => { window.removeEventListener('scroll', record); if (frame) cancelAnimationFrame(frame) }
  }, [location.key])

  const update = patch => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) {
      if (!v || (k !== 'q' && v === 'all')) next.delete(k)
      else next.set(k, v)
    }
    setParams(next, { replace: true })
  }

  return {
    params, update,
    catalogState: { fromCatalog: location.pathname.replace(/\/$/, ''), catalogHops: 1 },
    rememberPosition: () => remember(location.key, window.scrollY),
  }
}
