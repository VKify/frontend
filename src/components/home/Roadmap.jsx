import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { roadmapProducts } from '../../data/products'
import { ProductMark } from './ProductArtwork'
import { ProductStatus } from './ProductsGrid'
import Section, { SectionHeader } from '../common/Section'
import { useTranslation } from '../../i18n'

const leadKeys = { android: 'roadmapAndroid', 'android-tv': 'roadmapTv', desktop: 'roadmapDesktop' }

export default function Roadmap() {
  const { t } = useTranslation()
  return (
    <Section id="roadmap" variant="default" className="!pt-20 md:!pt-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader reveal={false} title={t('ecosystem.upcomingTitle')} />
        <ol className="grid gap-6 md:grid-cols-3 lg:gap-8">
          {roadmapProducts.map(product => (
            <li key={product.id} data-product={product.id} data-product-status={product.status} className="relative flex min-w-0 flex-col rounded-3xl border border-gray-200 bg-gray-50 p-7 dark:border-gray-800 dark:bg-gray-900 sm:p-8">
              <div className="mb-6 flex items-center justify-between gap-3">
                <span className="w-14 shrink-0"><ProductMark product={product} /></span>
                <ProductStatus product={product} />
              </div>
              <h3 className="font-display text-xl font-bold tracking-tight sm:text-2xl">{t(product.labelKey)}</h3>
              <p className="mt-3 flex-1 text-base leading-relaxed text-gray-600 dark:text-gray-400">{t('ecosystem.' + leadKeys[product.id])}</p>
              <Link to={product.href} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold text-blue-600 hover:underline focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-blue-400">{t('ecosystem.productDetailsLink')}<ArrowRight className="size-4" /></Link>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  )
}
