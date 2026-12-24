import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { roadmapProducts } from '../../data/products'
import { ProductMark, markWidth } from './ProductArtwork'
import { ProductStatus } from './ProductsGrid'
import Section, { SectionHeader } from '../common/Section'
import { useTranslation } from '../../i18n'

const leadKeys = { android: 'roadmapAndroid', 'android-tv': 'roadmapTv', desktop: 'roadmapDesktop' }

export default function Roadmap() {
  const { t } = useTranslation()
  return (
    <Section id="roadmap" variant="transparent" className="!py-20 sm:!py-24 lg:!py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader reveal={false} className="!mb-10 sm:!mb-14 lg:!mb-20" title={t('ecosystem.upcomingTitle')} />
        <ol className="grid gap-4 sm:gap-5 lg:grid-cols-3 lg:gap-8">
          {roadmapProducts.map(product => (
            <li key={product.id} data-product={product.id} data-product-status={product.status} className="min-w-0">
              <Link to={product.href} className={'group relative flex h-full min-w-0 items-start gap-4 rounded-3xl border border-gray-200 bg-white/80 p-5 transition-colors hover:border-blue-300 focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-gray-800 dark:bg-gray-900/80 dark:hover:border-blue-700 sm:gap-6 sm:p-7 lg:flex-col lg:p-8 ' + (product.id === 'desktop' ? 'flex-col sm:flex-row lg:flex-col' : '')}>
                <span className={markWidth(product, "w-14 shrink-0 sm:w-16 lg:w-14", "flex h-14 w-32 shrink-0 items-center sm:h-16 lg:h-14")}><ProductMark product={product} /></span>
                <div className="flex min-w-0 flex-1 flex-col items-start">
                  <h3 className="font-display text-xl font-bold tracking-tight text-gray-900 group-hover:text-blue-700 dark:text-white dark:group-hover:text-blue-300 sm:text-2xl">{t(product.labelKey)}</h3>
                  <div className="mt-2"><ProductStatus product={product} /></div>
                  <p className="mt-4 flex-1 text-sm leading-relaxed text-gray-600 dark:text-gray-400 sm:text-base">{t('ecosystem.' + leadKeys[product.id])}</p>
                </div>
                <ArrowRight aria-hidden="true" className="ml-auto size-5 shrink-0 self-center text-blue-600 motion-safe:transition-transform motion-safe:group-hover:translate-x-1 dark:text-blue-400 lg:mt-2 lg:self-end" />
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  )
}
