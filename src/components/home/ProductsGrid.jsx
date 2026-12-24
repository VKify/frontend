import { Link } from 'react-router-dom'
import { HashLink } from 'react-router-hash-link'
import { scrollWithOffset } from '../../utils/scroll'
import { availableProducts } from '../../data/products'
import BrowserLogo from '../common/BrowserLogo'
import { Download, ArrowRight } from 'lucide-react'
import { ProductMark } from './ProductArtwork'
import InstallButton from '../common/InstallButton'
import { primaryActionSurface } from '../common/Button'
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
      <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" />
      {t('ecosystem.status.' + product.status)}
    </span>
  )
}

export default function ProductsGrid() {
  const { t } = useTranslation()
  return (
    <div className="grid gap-6 md:grid-cols-2 lg:gap-8">
      {availableProducts.map(product => {
        const browser = product.id === 'browser'
        return (
          <article key={product.id} data-product={product.id} data-product-status={product.status}
            className="group relative isolate flex min-w-0 flex-col overflow-hidden rounded-3xl border border-gray-200 bg-white p-7 shadow-sm transition-colors hover:border-blue-300 focus-within:border-blue-500 dark:border-gray-800 dark:bg-gray-950 dark:hover:border-blue-800 sm:p-9 lg:p-10">
            <div aria-hidden="true" className={'pointer-events-none absolute -right-20 -top-20 -z-10 size-72 rounded-full blur-3xl ' + (browser ? 'bg-blue-500/10' : 'bg-orange-500/10')} />
            <div className="flex items-start justify-between gap-4">
              <span className="block w-16 shrink-0 sm:w-20"><ProductMark product={product} /></span>
              {browser && <div className="flex flex-wrap justify-end gap-2 sm:gap-3" role="img" aria-label="Chrome, Firefox, Edge">
                {['chrome','firefox','edge'].map(name => <BrowserLogo key={name} name={name} className="size-8 sm:size-9" />)}
              </div>}
            </div>
            <h3 className="mt-7 font-display text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl md:min-h-[2.4em] lg:min-h-0">
              {t('ecosystem.platforms.' + product.id + '.title')}
            </h3>
            <p className="mb-9 mt-4 flex-1 text-base leading-relaxed text-gray-600 dark:text-gray-400 sm:text-lg">
              {t(browser ? 'ecosystem.productBrowserLead' : 'ecosystem.productLampaLead')}
            </p>
            <div className="flex flex-col items-stretch gap-2 lg:flex-row lg:flex-wrap lg:items-start lg:gap-4">
              {browser ? <InstallButton size="md" label={t('common.install')} className="w-full lg:w-auto" /> : <HashLink to="/lampa#lampa-install" scroll={scrollWithOffset}
                className={'inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-5 py-2.5 font-semibold shadow-lg shadow-blue-500/25 focus-visible:ring-2 focus-visible:ring-blue-500 lg:w-auto ' + primaryActionSurface}>
                <Download className="size-5" />{t('ecosystem.installLampa')}
              </HashLink>}
              <Link to={product.href} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-1 text-sm font-semibold text-blue-600 hover:underline focus-visible:outline-blue-500 dark:text-blue-400">
                {t('ecosystem.productDetailsLink')}<ArrowRight className="size-4" />
              </Link>
            </div>
          </article>
        )
      })}
    </div>
  )
}
