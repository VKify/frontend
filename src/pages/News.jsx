import { useMemo, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import { Search, X, SearchX } from 'lucide-react'
import SEO from '../components/common/SEO'
import Button from '../components/common/Button'
import NewsCard from '../components/news/NewsCard'
import { news } from '../data/news'
import { useTranslation } from '../i18n'
import { useNewsList } from '../hooks/useNewsLocation'
import { searchNews } from '../utils/newsSearch'

const categoryIds = ['all', ...new Set(news.map(post => post.category))]

function NewsList({ entryKey, navType }) {
  const { t, lang } = useTranslation()
  const { query, category, update, rememberClick, articleState } = useNewsList(entryKey, navType)
  const search = useRef(null)
  const matches = useMemo(() => searchNews(news, query, lang), [query, lang])
  const categories = categoryIds.map(id => ({ id, count: id === 'all' ? matches.length : matches.filter(hit => hit.post.category === id).length }))
  const filtered = category === 'all' ? matches : matches.filter(hit => hit.post.category === category)
  const isSearching = !!query.trim()
  const isDefault = category === 'all' && !isSearching
  const featured = isDefault ? filtered[0]?.post : null
  const rest = featured ? filtered.slice(1) : filtered
  const hasOtherMatches = category !== 'all' && matches.length > 0
  const clearSearch = () => { update({ query: '' }); search.current?.focus({ preventScroll: true }) }
  const reset = () => { update({ query: '', category: 'all' }); search.current?.focus({ preventScroll: true }) }
  const showAllMatches = () => { update({ category: 'all' }); search.current?.focus({ preventScroll: true }) }

  return <div className="min-h-screen bg-white pb-16 pt-24 dark:bg-gray-950 sm:pb-20 sm:pt-28">
    <SEO title={t('newsPage.seoTitle')} description={t('newsPage.seoDescription')} url="/news" locale={lang} />
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
        <div>
          <h1 className="text-[clamp(2rem,6.6vw,3rem)] font-bold leading-tight tracking-tight text-gray-900 dark:text-white">{t('newsPage.titleTop')} <span className="text-blue-700 dark:text-blue-300">{t('newsPage.titleAccent')}</span></h1>
          <p className="mt-2 max-w-xl text-base leading-relaxed text-gray-600 dark:text-gray-400 sm:text-lg">{t('newsPage.subtitle')}</p>
        </div>
        <div role="search" aria-label={t('newsPage.searchLabel')} className="ym-hide-content relative w-full shrink-0 lg:w-[min(100%,25rem)]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-gray-500 dark:text-gray-400" aria-hidden="true" />
          <input ref={search} type="search" data-news-search className="site-focus ym-disable-keys min-h-12 w-full rounded-xl border border-gray-200 bg-gray-50 py-2 pl-11 pr-14 text-base text-gray-900 placeholder:text-gray-500 dark:border-gray-800 dark:bg-gray-900 dark:text-white dark:placeholder:text-gray-400 [&::-webkit-search-cancel-button]:hidden" autoComplete="off" spellCheck={false} aria-label={t('newsPage.searchLabel')} placeholder={t('newsPage.searchPlaceholder')} value={query} onChange={event => update({ query: event.target.value })} onKeyDown={event => { if (event.key === 'Escape' && query) {event.preventDefault();clearSearch()} }} />
          {!!query && <button type="button" data-news-clear onClick={clearSearch} aria-label={t('newsPage.searchClear')} className="site-focus ym-disable-clickmap absolute right-0.5 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-lg text-gray-600 hover:bg-gray-200 dark:text-gray-400 dark:hover:bg-gray-800"><X className="size-4" aria-hidden="true" /></button>}
        </div>
      </div>
      {/* Both entered text and query-dependent results are excluded from replay. */}
      <div className="ym-hide-content">
        <div className="mb-6 flex flex-col gap-3 border-b border-gray-200 pb-4 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
          <div role="group" aria-label={t('newsPage.categoryLabel')} className="grid auto-rows-fr grid-cols-2 gap-2 min-[540px]:flex min-[540px]:flex-wrap">
            {categories.map(cat => {
              const active = category === cat.id
              const label = cat.id === 'all' ? t('newsPage.allCategory') : t(`newsPage.filterLabels.${cat.id}`)
              return <button key={cat.id} data-news-filter={cat.id} type="button" aria-pressed={active} onClick={() => update({ category: cat.id })}
                className={`site-focus ym-disable-clickmap flex min-h-11 min-w-0 items-center justify-between gap-1.5 rounded-xl border px-2.5 py-2 text-[13px] font-medium leading-tight sm:text-sm transition-colors sm:min-h-9 sm:justify-center sm:px-3 ${active ? 'site-primary-action border-transparent' : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800'}`}>
                <span>{label}</span><span className={`shrink-0 rounded px-1.5 py-0.5 text-xs ${active ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'}`}>{cat.count}</span>
              </button>
            })}
          </div>
          <p role="status" aria-live="polite" aria-atomic="true" data-news-count className={isDefault ? 'sr-only' : 'shrink-0 text-sm text-gray-600 dark:text-gray-400'}>{t('newsPage.found', { count: filtered.length, total: news.length })}</p>
        </div>
        <div data-news-results>
          {filtered.length ? <div className="space-y-6">
            {featured && <NewsCard post={featured} featured state={articleState} onSelect={rememberClick} />}
            {rest.length > 0 && <section aria-label={featured ? t('newsPage.latest') : t('newsPage.searchLabel')}>
              {featured && <h2 className="mb-3 text-base font-semibold text-gray-900 dark:text-white">{t('newsPage.latest')}</h2>}
              <div className={isSearching ? 'grid gap-3 sm:gap-4' : 'grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5'}>
                {rest.map(({post,snippet}) => <NewsCard post={post} key={post.slug} heading={featured ? 'h3' : 'h2'} state={articleState} onSelect={rememberClick} searchResult={isSearching} snippet={snippet} />)}
              </div>
            </section>}
          </div> : <div data-news-empty className="grid min-h-[260px] place-items-center rounded-2xl border border-gray-200 bg-gray-50 p-6 text-center dark:border-gray-800 dark:bg-gray-900/60 sm:p-10">
            <div className="max-w-sm">
              <span className="mx-auto mb-4 grid size-12 place-items-center rounded-xl bg-white text-gray-500 dark:bg-gray-800 dark:text-gray-400"><SearchX className="size-6" aria-hidden="true" /></span>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">{news.length ? t(hasOtherMatches ? 'newsPage.categoryEmptyTitle' : 'newsPage.searchEmptyTitle') : t('newsPage.empty')}</h2>
              {!!news.length && <><p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-400">{hasOtherMatches ? t('newsPage.otherMatches', {count:matches.length}) : t('newsPage.searchEmptyHint')}</p>{hasOtherMatches ? <Button variant="secondary" onClick={showAllMatches} className="ym-disable-clickmap mt-4" data-news-show-all>{t('newsPage.showAllCategories')}</Button> : <Button variant="secondary" onClick={reset} className="ym-disable-clickmap mt-4" data-news-reset>{t('newsPage.resetFilters')}</Button>}</>}
            </div>
          </div>}
        </div>
      </div>
    </div>
  </div>
}

export default function News() {
  const { key } = useLocation()
  const navType = useNavigationType()
  return <NewsList key={key} entryKey={key} navType={navType} />
}
