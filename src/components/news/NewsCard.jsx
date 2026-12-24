import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useTranslation } from '../../i18n'
import NewsMeta from './NewsMeta'

export default function NewsCard({ post, featured = false, heading = 'h3', state, onSelect, searchResult = false, snippet = null }) {
  const { t, lang } = useTranslation()
  const { slug, date, category, image } = post
  const titleId = `news-card-title-${slug}`
  const tr = post.translations[lang] || post.translations.ru
  const Heading = featured ? 'h2' : heading
  return <Link to={`/news/${slug}`} state={state} onClick={event => onSelect?.(slug, event)}
    data-news-card={slug} aria-labelledby={titleId}
    className={`site-focus group min-w-0 overflow-hidden rounded-2xl border border-gray-200 bg-white transition-colors duration-150 hover:border-blue-300 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-blue-800 ${featured ? 'grid items-center gap-4 p-3 sm:gap-6 sm:p-4 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]' : searchResult ? 'grid items-center gap-3 p-3 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_auto] sm:gap-4 lg:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto]' : 'flex h-full flex-col'}`}>
    <div className={`relative aspect-[1200/630] w-full overflow-hidden bg-gray-100 dark:bg-gray-800 ${featured || searchResult ? 'rounded-xl' : 'border-b border-gray-200 dark:border-gray-800'}`}>
      {image && <img src={image} alt="" width="1200" height="630" loading={featured ? 'eager' : 'lazy'} decoding="async" className="absolute inset-0 h-full w-full object-contain" />}
    </div>
    <div className={`flex min-w-0 flex-col gap-3 ${featured ? 'px-2 pb-2 sm:px-2 md:py-2 md:pr-3 lg:pr-5' : searchResult ? 'px-1 pb-1 sm:gap-2 sm:p-1' : 'flex-1 p-4 sm:p-5'}`}>
      <NewsMeta date={date} category={category} readTime={tr.readTime} featured={featured} />
      <Heading id={titleId} className={`font-bold leading-snug text-gray-900 transition-colors group-hover:text-blue-700 dark:text-white dark:group-hover:text-blue-300 ${featured ? 'text-xl sm:text-2xl lg:text-3xl' : 'line-clamp-3 text-lg sm:text-xl'}`}>{tr.title}</Heading>
      <p data-news-snippet={snippet ? 'body' : undefined} className={`text-sm leading-relaxed text-gray-600 dark:text-gray-400 ${featured ? 'line-clamp-3 sm:text-base' : searchResult ? 'line-clamp-3' : 'line-clamp-2'}`}>{snippet ? <><span className="font-medium text-blue-700 dark:text-blue-300">{t('newsPage.inArticle')} </span>{snippet}</> : tr.excerpt}</p>
      {featured ? <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-blue-300">{t('newsPage.readMore')}<ArrowRight className="size-4" aria-hidden="true" /></span> : <span className={`mt-auto inline-flex justify-end pt-1 text-gray-500 group-hover:text-blue-700 dark:text-gray-400 dark:group-hover:text-blue-300 ${searchResult ? 'sm:hidden' : ''}`}><ArrowRight className="size-4" aria-hidden="true" /></span>}
    </div>
    {searchResult && <ArrowRight className="hidden size-4 shrink-0 text-gray-500 group-hover:text-blue-700 dark:text-gray-400 dark:group-hover:text-blue-300 sm:block" aria-hidden="true" />}
  </Link>
}
