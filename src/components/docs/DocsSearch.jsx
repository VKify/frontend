import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowDown, ArrowUp, ArrowUpRight, BookOpen, CornerDownLeft, FileText, Search, X } from 'lucide-react'
import { useTranslation } from '../../i18n'
import { docsSearchIndex, searchDocs } from '../../data/docsSearch'
import { jumpToDocAnchor } from './DocsNavigation'

const quickLinks = ['/docs/view#custom_theme', '/docs/center#voice_download', '/docs/lampa#install', 'web-wallpapers']
  .map(id => docsSearchIndex.find(entry => entry.id === id)).filter(Boolean)
const isMac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || '')
const groupKey = entry => entry.pathname.startsWith('/docs/lampa') ? 'lampa' : entry.pathname.startsWith('/docs/web-wallpapers') ? 'guide' : 'browser'
const grouped = entries => {
  const groups = new Map()
  entries.forEach(entry => {
    const key = groupKey(entry)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(entry)
  })
  return [...groups]
}

export default function DocsSearch({ variant = 'compact' }) {
  const { t, lang } = useTranslation()
  const { pathname, hash, key } = useLocation()
  const navigate = useNavigate()
  const id = useId()
  const trigger = useRef(null), dialog = useRef(null), input = useRef(null), results = useRef(null), previousFocus = useRef(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(0)
  const active = query.trim().length > 0
  const { matches, total } = useMemo(() => searchDocs(query, lang), [query, lang])
  const groups = active ? grouped(matches) : [['quick', quickLinks]]
  const rows = groups.flatMap(([, entries]) => entries)
  const current = rows[Math.min(selected, Math.max(0, rows.length - 1))]
  const optionId = index => id + '-result-' + index
  const shortcut = isMac() ? '⌘ K' : 'Ctrl K'

  function show() {
    if (!dialog.current || dialog.current.open) return
    previousFocus.current = document.activeElement
    setQuery(''); setSelected(0); setOpen(true)
    dialog.current.showModal()
    input.current?.focus({ preventScroll: true })
  }
  function close(restore = true) {
    if (dialog.current?.open) dialog.current.close()
    setOpen(false); setQuery(''); setSelected(0)
    if (restore) {
      const previous = previousFocus.current
      const target = previous?.isConnected && previous !== document.body && previous !== document.documentElement ? previous : trigger.current
      target?.focus({ preventScroll: true })
    }
  }
  useEffect(() => {
    function keyboard(event) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || (event.code !== 'KeyK' && event.key.toLowerCase() !== 'k')) return
      if (event.defaultPrevented || event.isComposing || event.repeat) return
      if (event.target instanceof HTMLElement && (event.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) && !dialog.current?.open) return
      event.preventDefault()
      if (dialog.current?.open) input.current?.focus()
      else show()
    }
    window.addEventListener('keydown', keyboard)
    return () => window.removeEventListener('keydown', keyboard)
  }, [])
  useEffect(() => { if (dialog.current?.open) close(false) }, [key])
  useEffect(() => {
    if (!open || !current) return
    const list = results.current, item = document.getElementById(optionId(rows.indexOf(current)))
    if (!list || !item) return
    const box = list.getBoundingClientRect(), selected = item.getBoundingClientRect()
    const delta = selected.top < box.top ? selected.top - box.top : selected.bottom > box.bottom ? selected.bottom - box.bottom : 0
    if (delta) list.scrollTo({ top: list.scrollTop + delta, behavior: 'instant' })
  }, [selected, query, open])

  function go(entry, event) {
    if (!entry || (event && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button > 0))) return
    event?.preventDefault()
    close(false)
    if (entry.pathname === pathname + hash) {
      requestAnimationFrame(() => {
        if (hash) jumpToDocAnchor(hash, true, true)
        else { window.scrollTo({ top: 0, behavior: 'instant' }); document.querySelector('main h1')?.focus({ preventScroll: true }) }
      })
      return
    }
    navigate(entry.pathname, { state: { docsJump: true } })
  }

  return <div data-docs-search className={'min-w-0 ' + (variant === 'hero' ? 'w-full' : 'w-auto shrink-0')}>
    <button ref={trigger} type="button" data-docs-search-trigger data-variant={variant} onClick={show} aria-label={t('docsPage.searchLabel')} aria-haspopup="dialog" aria-expanded={open} aria-keyshortcuts="Control+K Meta+K"
      className={'group inline-flex min-h-11 items-center gap-2.5 rounded-xl border text-left font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ' +
        (variant === 'hero' ? 'w-full min-h-14 border-blue-500/25 bg-white/90 px-4 py-3 text-gray-700 shadow-sm hover:border-blue-500/60 hover:bg-blue-50 dark:bg-gray-900/90 dark:text-gray-200 dark:hover:bg-gray-800' : 'border-gray-200 bg-white px-3 py-2 text-sm text-gray-600 hover:border-blue-500/50 hover:text-blue-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:text-blue-300')}>
      <Search className={'shrink-0 text-blue-600 dark:text-blue-400 ' + (variant === 'hero' ? 'size-5' : 'size-4')} aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate text-sm">{t(variant === 'hero' ? 'docsPage.searchPlaceholder' : 'docsPage.searchShort')}</span>
      <kbd aria-hidden="true" className={'shrink-0 whitespace-nowrap rounded-md border border-gray-200 bg-gray-50 px-1.5 py-1 font-mono text-[11px] leading-none text-gray-500 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-400 ' + (variant === 'hero' ? 'hidden sm:inline-flex' : 'hidden lg:inline-flex')}>{shortcut}</kbd>
    </button>
    <dialog ref={dialog} data-docs-palette aria-labelledby={id + '-title'} onCancel={event => { event.preventDefault(); close() }} onKeyDownCapture={event => {
        // type=search consumes the initial Escape on some browser builds.
        if (event.key === 'Escape' && !event.nativeEvent?.isComposing) { event.preventDefault(); event.stopPropagation(); close() }
        if (event.key === 'Tab') {
          const controls = [...event.currentTarget.querySelectorAll('button:not([disabled]), input:not([disabled])')].filter(el => el.offsetHeight > 0)
          if (controls.length && event.shiftKey && document.activeElement === controls[0]) { event.preventDefault(); controls.at(-1).focus() }
          else if (controls.length && !event.shiftKey && document.activeElement === controls.at(-1)) { event.preventDefault(); controls[0].focus() }
        }
      }}
      onClick={event => { if (event.target === event.currentTarget) close() }}
      className="ym-hide-content docs-palette fixed inset-x-0 top-[min(12dvh,100px)] m-auto mt-0 w-[calc(100%-24px)] max-w-[620px] overflow-visible rounded-2xl border-0 bg-transparent p-0 text-gray-900 dark:text-gray-100">
      <div className="flex max-h-[min(75dvh,640px)] min-h-0 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-900">
        <div className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-5">
          <h2 id={id + '-title'} className="text-sm font-semibold text-gray-800 dark:text-gray-200">{t('docsPage.searchLabel')}</h2>
          <button type="button" aria-label={t('docsPage.searchClose')} onClick={() => close()} className="grid size-10 shrink-0 place-items-center rounded-lg text-gray-500 hover:bg-gray-100 focus-visible:outline-blue-500 dark:text-gray-400 dark:hover:bg-gray-800"><X className="size-5" aria-hidden="true" /></button>
        </div>
        <form className="ym-disable-submit relative mx-3 mb-3 mt-2 sm:mx-5" role="search" aria-label={t('docsPage.searchLabel')} onSubmit={event => { event.preventDefault(); if (!event.nativeEvent?.isComposing) go(current) }}>
          <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <input ref={input} type="search" role="combobox" autoComplete="off" maxLength={120} value={query} aria-label={t('docsPage.searchLabel')} aria-expanded={open && rows.length > 0} aria-autocomplete="list" aria-controls={id + '-results'} aria-activedescendant={current ? optionId(rows.indexOf(current)) : undefined}
            placeholder={t('docsPage.searchPlaceholder')} onChange={event => { setQuery(event.target.value); setSelected(0) }} onKeyDown={event => {
              if (event.nativeEvent?.isComposing) return
              if (rows.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
                event.preventDefault()
                setSelected(index => (index + (event.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length)
              }
            }}
            className="ym-disable-keys min-h-12 w-full rounded-xl border border-blue-500/30 bg-blue-50/50 py-3 pl-11 pr-12 text-base text-gray-900 outline-none placeholder:text-gray-500 focus-visible:border-blue-500 focus-visible:ring-2 focus-visible:ring-blue-500/25 dark:bg-gray-950 dark:text-white dark:placeholder:text-gray-400 [&::-webkit-search-cancel-button]:hidden" />
          {active && <button type="button" onClick={() => { setQuery(''); setSelected(0); input.current?.focus() }} aria-label={t('docsPage.searchClear')} className="absolute right-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-lg text-gray-500 hover:bg-gray-100 focus-visible:outline-blue-500 dark:text-gray-400 dark:hover:bg-gray-800"><X className="size-4" aria-hidden="true" /></button>}
        </form>
        <div ref={results} id={id + '-results'} role="listbox" aria-label={t('docsPage.searchLabel')} className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-y border-gray-100 p-2 dark:border-gray-800 sm:p-3">
          {rows.length ? groups.map(([group, entries]) => <div key={group} role="group" aria-label={t('docsPage.searchGroup.' + group)} className="mb-2 last:mb-0">
            <p aria-hidden="true" className="px-3 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400">{t('docsPage.searchGroup.' + group)}</p>
            {entries.map(entry => {
              const index = rows.indexOf(entry), activeRow = current === entry
              const Icon = entry.kind === 'page' ? BookOpen : FileText
              return <Link key={entry.id} id={optionId(index)} role="option" aria-selected={activeRow} tabIndex={-1} to={entry.pathname} onClick={event => go(entry, event)} onPointerMove={() => setSelected(index)}
                className={'ym-disable-tracklink flex min-h-14 items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ' + (activeRow ? 'bg-blue-500/10 text-blue-700 dark:text-blue-300' : 'text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800')}>
                <span className={'grid size-9 shrink-0 place-items-center rounded-lg ' + (activeRow ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400' : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400')}><Icon aria-hidden="true" className="size-4" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{entry.title[lang]}</span>
                  {entry.kind !== 'page' && <span className="mt-0.5 block text-xs text-gray-600 dark:text-gray-400">{entry.page[lang]}{entry.section && ' · ' + entry.section[lang]}</span>}
                </span>
                {activeRow ? <CornerDownLeft aria-hidden="true" className="size-4 shrink-0" /> : <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-gray-400" />}
              </Link>
            })}
          </div>) : <div className="px-4 py-10 text-center">
            <span className="mx-auto mb-3 grid size-11 place-items-center rounded-xl bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"><Search className="size-5" aria-hidden="true" /></span>
            <p className="text-sm font-medium text-gray-900 dark:text-white">{t('docsPage.searchEmptyTitle')}</p>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{t('docsPage.searchEmpty')}</p>
          </div>}
        </div>
        <div className="flex min-h-11 items-center justify-between gap-3 px-4 py-2 text-xs text-gray-500 dark:text-gray-400 sm:px-5">
          <p role="status">{active ? (total ? t(total > matches.length ? 'docsPage.searchLimited' : 'docsPage.searchCount', { count: matches.length, total }) : t('docsPage.searchEmptyTitle')) : t('docsPage.searchLocal')}</p>
          <span aria-hidden="true" className="hidden items-center gap-2 sm:flex"><ArrowUp className="size-3" /><ArrowDown className="size-3" />{t('docsPage.searchMove')}<span className="text-gray-300 dark:text-gray-600">·</span><CornerDownLeft className="size-3" />{t('docsPage.searchOpen')}</span>
        </div>
      </div>
    </dialog>
  </div>
}
