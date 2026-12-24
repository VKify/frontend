import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigationType, useNavigate } from 'react-router-dom'
import { ChevronDown, List } from 'lucide-react'
import { useTranslation } from '../../i18n'

const positions = new Map()
const remember = (key, y) => {
  positions.set(key, y)
  if (positions.size > 80) positions.delete(positions.keys().next().value)
}

export function jumpToDocAnchor(hash, focus = false, smooth = false) {
  let id
  try { id = decodeURIComponent(hash.replace(/^#/, '')) } catch { return }
  const target = document.getElementById(id)
  if (!target) return
  const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 96
  const distance = Math.abs(target.getBoundingClientRect().top - margin)
  const animate = smooth && distance <= innerHeight * 3 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  target.scrollIntoView({ block: 'start', behavior: animate ? 'smooth' : 'instant' })
  if (focus) (target.querySelector('h2') || target).focus({ preventScroll: true })
}

export function useDocsNavigation(features = [], slug = '') {
  const location = useLocation()
  const navigationType = useNavigationType()
  const [active, setActive] = useState(null)
  const previousPath = useRef(location.pathname)
  const mounted = useRef(false)
  useLayoutEffect(() => {
    const saved = navigationType === 'POP' ? positions.get(location.key) : undefined
    const explicit = location.state?.docsJump && navigationType !== 'POP'
    const sameDocument = mounted.current && previousPath.current === location.pathname
    previousPath.current = location.pathname
    mounted.current = true
    // Route and media layout are available before paint. Direct links and Back
    // land immediately; only intentional, nearby in-document jumps animate.
    if (location.hash) jumpToDocAnchor(location.hash, explicit, explicit && sameDocument)
    else {
      window.scrollTo({ top: saved ?? 0, behavior: 'instant' })
      if (explicit) document.querySelector('main h1')?.focus({ preventScroll: true })
    }
    const record = () => remember(location.key, window.scrollY)
    record()
    window.addEventListener('scroll', record, { passive: true })
    return () => window.removeEventListener('scroll', record)
  }, [location.key, location.hash, slug, navigationType])

  useEffect(() => {
    let frame
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        let current = null
        for (const feature of features) {
          const el = document.getElementById(feature.anchor)
          if (el && el.getBoundingClientRect().top <= (parseFloat(getComputedStyle(el).scrollMarginTop) || 96) + 32) current = feature.anchor
        }
        setActive(current)
      })
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    // Lazy screenshots can resize content without a scroll event.
    const observer = new ResizeObserver(update)
    const article = document.querySelector('[data-docs-article]')
    if (article) observer.observe(article)
    return () => { observer.disconnect(); cancelAnimationFrame(frame); window.removeEventListener('scroll', update); window.removeEventListener('resize', update) }
  }, [features, slug])
  return active
}

export function DocsSectionSelect({ documents, current }) {
  const { lang, t } = useTranslation()
  const navigate = useNavigate()
  return <label className="mb-6 flex items-center gap-3 lg:hidden">
    <span className="sr-only">{t('docsPage.sectionSelect')}</span>
    <select aria-label={t('docsPage.sectionSelect')} value={current} onChange={event => navigate('/docs/' + event.target.value)}
      className="min-h-12 min-w-0 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-900 focus-visible:outline-2 focus-visible:outline-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white">
      {documents.map(doc => <option key={doc.slug} value={doc.slug}>{(doc[lang] || doc.ru).title}</option>)}
    </select>
  </label>
}

export function DocsToc({ features, active, mobile = false }) {
  const { t, lang } = useTranslation()
  const { pathname, hash, key } = useLocation()
  const details = useRef(null)
  const scroller = useRef(null)
  function revealActive() {
    const strip = scroller.current, item = strip?.querySelector('[aria-current=location]')
    if (!strip || !item || !strip.offsetHeight) return
    const box = strip.getBoundingClientRect(), selected = item.getBoundingClientRect()
    const shift = selected.top < box.top ? selected.top - box.top : selected.bottom > box.bottom ? selected.bottom - box.bottom : 0
    if (shift) strip.scrollTo({ top: strip.scrollTop + shift, behavior: 'instant' })
  }
  useEffect(() => { if (details.current) details.current.open = false }, [key])
  useEffect(() => { revealActive() }, [active])
  const links = <nav aria-label={t('docsPage.onThisPage')} className="space-y-0.5">
    {features.map(feature => {
      const selected = active === feature.anchor
      const href = '#' + feature.anchor
      return <Link key={feature.anchor} to={pathname + href} state={{ docsJump: true }} aria-current={selected ? 'location' : undefined}
        onClick={event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button > 0) return
          if (details.current) details.current.open = false
          if (href === hash) { event.preventDefault(); jumpToDocAnchor(href, true, true) }
        }}
        className={'flex min-h-11 items-center rounded-lg border-l-2 px-3 py-2 text-sm leading-snug focus-visible:outline-2 focus-visible:outline-blue-500 xl:min-h-10 ' +
          (selected ? 'border-blue-500 bg-blue-500/10 font-medium text-blue-700 dark:text-blue-300' : 'border-transparent text-gray-600 hover:bg-gray-100 hover:text-gray-950 dark:text-gray-400 dark:hover:bg-gray-900 dark:hover:text-white')}>
        {(feature[lang] || feature.ru).title}
      </Link>
    })}
  </nav>

  if (!mobile) return <aside ref={scroller} data-docs-toc="desktop" className="hidden self-start xl:sticky xl:top-24 xl:block xl:max-h-[calc(100dvh-7rem)] xl:overflow-y-auto xl:overscroll-contain">
    <p className="mb-3 border-b border-gray-200 pb-3 text-xs font-semibold uppercase tracking-wide text-gray-600 dark:border-gray-800 dark:text-gray-400">{t('docsPage.onThisPage')}</p>
    {links}
  </aside>

  const current = features.find(f => f.anchor === active)
  return <div data-docs-toc="mobile" className="sticky top-16 z-30 mb-7 pt-2 lg:top-20 xl:hidden">
    <details ref={details} onToggle={event => { if (event.currentTarget.open) revealActive() }} onKeyDown={event => {
      if (event.key === 'Escape' && details.current?.open) {
        details.current.open = false
        details.current.querySelector('summary')?.focus()
      }
    }} className="group relative rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-950">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-blue-500 [&::-webkit-details-marker]:hidden">
        <List aria-hidden="true" className="size-4 shrink-0 text-blue-600 dark:text-blue-400" />
        <span className="min-w-0 flex-1 truncate text-gray-700 dark:text-gray-200">{t('docsPage.onThisPage')}{current && <span className="font-normal text-gray-500 dark:text-gray-400">{' · ' + (current[lang] || current.ru).title}</span>}</span>
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-gray-500 group-open:rotate-180 dark:text-gray-400" />
      </summary>
      <div ref={scroller} className="absolute inset-x-0 top-full mt-1 max-h-[min(26rem,calc(100dvh-10rem))] overflow-y-auto overscroll-contain rounded-xl border border-gray-200 bg-white p-2 shadow-lg dark:border-gray-700 dark:bg-gray-950">
        {links}
      </div>
    </details>
  </div>
}
