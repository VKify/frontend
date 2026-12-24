import { useId, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowUpRight, Search, X } from 'lucide-react'
import { useTranslation } from '../../i18n'
import { searchDocs } from '../../data/docsSearch'
import { jumpToDocAnchor } from './DocsNavigation'

export default function DocsSearch() {
  const { t, lang } = useTranslation()
  const { pathname, hash } = useLocation()
  const navigate = useNavigate()
  const id = useId()
  const inputRef = useRef(null)
  const [query, setQuery] = useState('')
  const { matches, total } = useMemo(() => searchDocs(query, lang), [query, lang])
  const active = query.trim().length > 0
  function go(entry, event) {
    if (event && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button > 0)) return
    setQuery('')
    if (entry.pathname === pathname + hash) {
      event?.preventDefault()
      requestAnimationFrame(() => {
        if (hash) jumpToDocAnchor(hash, true)
        else { window.scrollTo({ top: 0, behavior: 'instant' }); document.querySelector('main h1')?.focus({ preventScroll: true }) }
      })
      return
    }
    if (!event) navigate(entry.pathname, { state: { docsJump: true } })
  }
  return (
    <div data-docs-search className="ym-hide-content relative mb-7 max-w-3xl" onKeyDown={event => {
      if (event.key === 'Escape' && active) {
        event.preventDefault()
        setQuery('')
        inputRef.current?.focus()
      }
    }}>
      <form className="ym-disable-submit relative" role="search" aria-label={t('docsPage.searchLabel')} onSubmit={event => {
        event.preventDefault()
        if (matches[0]) go(matches[0])
      }}>
        <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-gray-500 dark:text-gray-400" />
        <input ref={inputRef} id={id} type="search" autoComplete="off" maxLength={120} value={query} aria-label={t('docsPage.searchLabel')} aria-controls={active ? id + '-results' : undefined}
          placeholder={t('docsPage.searchPlaceholder')}
          onChange={event => setQuery(event.target.value)}
          className="ym-disable-keys min-h-12 w-full rounded-xl border border-gray-200 bg-white py-3 pl-11 pr-12 text-sm text-gray-900 outline-none placeholder:text-gray-500 focus-visible:border-blue-500 focus-visible:ring-2 focus-visible:ring-blue-500/30 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:placeholder:text-gray-400 [&::-webkit-search-cancel-button]:hidden"
        />
        {active && <button type="button" onClick={() => { setQuery(''); inputRef.current?.focus() }} aria-label={t('docsPage.searchClear')}
          className="absolute right-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-lg text-gray-500 hover:bg-gray-100 focus-visible:outline-blue-500 dark:text-gray-400 dark:hover:bg-gray-800"><X className="size-4" aria-hidden="true" /></button>}
      </form>
      {active && <div id={id + '-results'} className="mt-2 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-900">
        <p role="status" className="px-4 py-3 text-xs font-medium text-gray-600 dark:text-gray-400">{total ? t(total > matches.length ? 'docsPage.searchLimited' : 'docsPage.searchCount', { count: matches.length, total }) : t('docsPage.searchEmpty')}</p>
        {!!matches.length && <ul aria-label={t('docsPage.searchLabel')} className="max-h-[min(26rem,55vh)] divide-y divide-gray-100 overflow-y-auto overscroll-contain border-t border-gray-100 dark:divide-gray-800 dark:border-gray-800">
          {matches.map(entry => <li key={entry.id}>
            <Link to={entry.pathname} state={{ docsJump: true }} onClick={event => go(entry, event)}
              className="ym-disable-tracklink flex min-h-14 items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-gray-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-500 dark:hover:bg-gray-800/80">
              <span className="min-w-0">
                <span className="block font-medium text-gray-900 dark:text-gray-100">{entry.title[lang]}</span>
                {entry.kind !== 'page' && <span className="mt-0.5 block text-xs text-gray-600 dark:text-gray-400">{entry.page[lang]}{entry.section && ' · ' + entry.section[lang]}</span>}
              </span>
              <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-gray-400 dark:text-gray-500" />
            </Link>
          </li>)}
        </ul>}
      </div>}
    </div>
  )
}
