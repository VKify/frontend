import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { HashLink } from 'react-router-hash-link'
import { scrollWithOffset } from '../../utils/scroll'
import { availableProducts, roadmapProducts } from '../../data/products'
import { ProductMark } from './ProductArtwork'
import InstallButton from '../common/InstallButton'
import { useTranslation } from '../../i18n'

const badgeColors = {
  ready: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  development: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
  planned: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',
  longTerm: 'bg-cyan-500/10 text-cyan-800 dark:text-cyan-300',
  backlog: 'bg-orange-500/10 text-orange-800 dark:text-orange-300',
}

export function ProductStatus({ product }) {
  const { t } = useTranslation()
  return (
    <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${badgeColors[product.status]}`}>
      <span className="size-1.5 rounded-full bg-current" />
      {t('ecosystem.status.' + product.status)}
    </span>
  )
}

export default function ProductsGrid({ group = 'ready' }) {
  const { t } = useTranslation()
  const ready = group === 'ready'
  return (
    <div className={'grid gap-3 sm:gap-4 ' + (ready ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3')}>
      {(ready ? availableProducts : roadmapProducts).map(product => (
        <article key={product.id} data-product={product.id} data-product-status={product.status} className="flex min-w-0 flex-col rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="w-12 shrink-0" aria-hidden="true"><ProductMark product={product} /></span>
            <div className="min-w-0">
              <ProductStatus product={product} />
              <h3 className="mt-2 font-display text-xl font-bold tracking-tight"><Link to={product.href} className="hover:text-blue-600 dark:hover:text-blue-400">{t(product.labelKey)}</Link></h3>
            </div>
          </div>
          <p className="my-4 flex-1 text-sm leading-relaxed text-gray-600 dark:text-gray-400">{t('ecosystem.platforms.' + product.id + '.summary')}</p>
          <div className="flex flex-wrap items-start gap-3">
            {product.id === 'browser' && <InstallButton size="sm" label={t('common.install')} />}
            {product.id === 'lampa' && ready && <HashLink to="/lampa#lampa-install" scroll={scrollWithOffset} className="inline-flex min-h-10 items-center rounded-xl bg-[#0077ff] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600">{t('ecosystem.installLampa')}</HashLink>}
            <Link to={product.href} className="inline-flex min-h-10 items-center gap-2 rounded-xl px-1 text-sm font-semibold text-blue-600 hover:underline focus-visible:outline-blue-500 dark:text-blue-400">
              {t('ecosystem.productDetailsLink')}<ArrowUpRight className="size-4" />
            </Link>
          </div>
        </article>
      ))}
    </div>
  )
}
