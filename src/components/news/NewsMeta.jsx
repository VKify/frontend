import { Calendar, Clock } from 'lucide-react'
import { useTranslation } from '../../i18n'

// News dates are editorial calendar dates, not instants in the visitor's
// timezone, so UTC preserves the published date in every locale.
const formatDate = (date, locale) => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(date))

export default function NewsMeta({ date, category, readTime, featured = false }) {
  const { t } = useTranslation()
  return <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs leading-5 text-gray-600 dark:text-gray-400 sm:text-sm">
    <span data-news-category={category} className="rounded-md bg-blue-50 px-2 py-0.5 font-semibold text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">{t(`newsPage.categories.${category}`)}</span>
    {featured && <span className="font-medium text-gray-600 dark:text-gray-400">{t('newsPage.featured')}</span>}
    <time dateTime={date} className="inline-flex items-center gap-1.5"><Calendar className="size-3.5 shrink-0" aria-hidden="true" />{formatDate(date, t('newsPage.locale'))}</time>
    {!!readTime && <span className="inline-flex items-center gap-1.5"><Clock className="size-3.5 shrink-0" aria-hidden="true" />{t('newsPage.readTime', { count: readTime })}</span>}
  </div>
}
