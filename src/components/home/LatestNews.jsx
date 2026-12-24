import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import previewNews from 'virtual:vkify-home-news'
import { useTranslation } from '../../i18n'
import Section, { SectionHeader } from '../common/Section'

export default function LatestNews() {
  const { t, lang } = useTranslation()
  return (
    <Section id="latest-news" variant="transparent" className="!py-20 sm:!py-24 lg:!py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader reveal={false} className="!mb-10 sm:!mb-14 lg:!mb-20" title={t('ecosystem.latest')} />
        <div className="grid items-stretch gap-6 md:grid-cols-3 lg:gap-8">
          {previewNews.map(post => {
            const tr = post.translations[lang] || post.translations.ru
            return (
              <Link key={post.slug} to={'/news/' + post.slug} className="group flex min-w-0 flex-col overflow-hidden rounded-3xl border border-gray-200 bg-white transition-colors hover:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-gray-800 dark:bg-gray-950 dark:hover:border-blue-800">
                <div className="overflow-hidden border-b border-gray-200 dark:border-gray-800"><img src={post.image} alt="" loading="lazy" className="block aspect-[1200/630] w-full shrink-0 object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.02]" /></div>
                <div className="flex flex-1 flex-col p-6 md:p-5 lg:p-8">
                  <div className="flex items-center justify-between gap-3"><time dateTime={post.date} className="text-sm text-gray-500 dark:text-gray-400">{new Date(post.date).toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}</time><ArrowRight className="size-5 shrink-0 text-blue-600 motion-safe:transition-transform motion-safe:group-hover:translate-x-1 dark:text-blue-400" aria-hidden="true" /></div>
                  <h3 className="mt-4 flex-1 font-display text-lg font-bold leading-snug lg:text-xl text-gray-900 group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">{tr.title}</h3>
                </div>
              </Link>
            )
          })}
        </div>
        <div className="mt-10 flex justify-center">
          <Link to="/news" className="inline-flex min-h-12 items-center gap-3 rounded-xl border border-gray-200 bg-white px-6 py-3 font-semibold text-gray-900 transition-colors hover:border-blue-500 hover:text-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:hover:text-blue-400">{t('ecosystem.allNews')}<ArrowRight className="size-5" /></Link>
        </div>
      </div>
    </Section>
  )
}
