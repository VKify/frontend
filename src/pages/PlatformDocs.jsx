import { ArrowUpRight, BookOpen, ArrowRight, Clock3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import SEO from '../components/common/SEO'
import { ProductMark } from '../components/home/ProductArtwork'
import { DocsContent } from '../components/docs/DocsMotion'
import DocsSearch from '../components/docs/DocsSearch'
import { useDocsNavigation } from '../components/docs/DocsNavigation'
import { products } from '../data/products'
import { useTranslation } from '../i18n'

const noSections = []
const names = { browser: ['Расширение для браузера', 'Browser extension'], android: ['Android', 'Android'], lampa: ['Lampa', 'Lampa'], 'android-tv': ['Android TV', 'Android TV'], desktop: ['Компьютеры', 'Desktop'] }

export default function PlatformDocs({ platform }) {
  const { lang, t } = useTranslation()
  useDocsNavigation(noSections, platform || 'platforms')
  const label = (ru, en) => lang === 'ru' ? ru : en
  const name = id => label(...names[id])
  const title = label('Документация', 'Documentation')
  const ready = products.filter(p => ['browser', 'lampa'].includes(p.id))
  const upcoming = products.filter(p => !ready.includes(p))
  const seo = <SEO title={platform ? title + ' · ' + name(platform) : title} url={platform ? '/docs/' + platform : '/docs'} robots={platform ? 'noindex, follow' : 'index, follow'} description={platform ? label('Документация находится в разработке. Информация о продукте уже доступна.', 'Documentation is in development. Product information is already available.') : label('Руководства по установке и настройке VKify для браузера и Lampa.', 'Installation and settings guides for VKify browser extension and Lampa.')} />
  if (platform) return <>
    {seo}
    <DocsContent>
      <article data-docs-article="platform" className="min-w-0 w-full max-w-[780px]">
          <div className="mb-5 flex h-14 w-14 items-center"><ProductMark product={products.find(p => p.id === platform)} /></div>
          <span className="mb-3 inline-flex items-center gap-2 rounded-full bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-600 dark:bg-gray-900 dark:text-gray-400"><Clock3 className="size-3.5" />{label('Документация в разработке', 'Documentation in development')}</span>
          <h1 tabIndex={-1} className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-4xl">{name(platform)}</h1>
          <p className="mt-3 max-w-[60ch] text-lg leading-relaxed text-gray-600 dark:text-gray-400">{label('Инструкции появятся здесь. О самом продукте можно узнать уже сейчас.', 'Guides will appear here. You can explore the product now.')}</p>
          <Link to={'/' + platform} className="site-focus mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-500">{label('О продукте', 'Explore the product')}<ArrowUpRight className="size-4" /></Link>
        </article>
    </DocsContent>
  </>
  return (
    <div className="relative isolate min-h-screen bg-white pb-20 pt-28 text-gray-900 dark:bg-gray-950 dark:text-white">
      {seo}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-96 bg-[radial-gradient(ellipse_at_top,rgba(0,119,255,0.12),transparent_70%)]" />
      <div data-docs-shell className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <DocsContent>
          <div className="grid items-end gap-6 border-b border-gray-200 pb-8 dark:border-gray-800 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-10">
            <div>
              <div className="mb-5 flex size-12 items-center justify-center rounded-2xl border border-blue-500/20 bg-blue-500/10 text-blue-500"><BookOpen className="size-6" aria-hidden="true" /></div>
              <h1 tabIndex={-1} className="font-display text-4xl font-bold tracking-tight sm:text-5xl">{title}</h1>
              <p className="mt-4 max-w-xl text-lg text-gray-600 dark:text-gray-400">{label('Начните с установки. Настройте VKify под себя.', 'Start with installation. Make VKify your own.')}</p>
            </div>
            <div className="min-w-0">
              <p className="mb-2 text-sm font-medium text-gray-600 dark:text-gray-400">{t('docsPage.searchLabel')}</p>
              <DocsSearch variant="hero" />
            </div>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {ready.map(product => <Link key={product.id} to={'/docs/' + product.id} className="group relative flex flex-col rounded-3xl border border-gray-200 bg-gray-50 p-6 transition-colors hover:border-blue-500/50 focus-visible:outline-blue-500 dark:border-gray-800 dark:bg-gray-900/50 sm:p-8">
              <div className="mb-7 flex items-center justify-between"><span className="w-14"><ProductMark product={product} /></span><ArrowUpRight className="size-5 text-gray-400 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-blue-500" /></div>
              <h2 className="text-2xl font-semibold tracking-tight">{name(product.id)}</h2>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-gray-600 dark:text-gray-400">{product.id === 'browser' ? label('Оформление, музыка, приватность и инструменты для ВКонтакте.', 'Appearance, music, privacy and tools for VK.') : label('Установка плагина, подключение прокси и поиск видео.', 'Plugin installation, proxy setup and video search.')}</p>
              <span className="mt-7 inline-flex items-center gap-2 border-t border-gray-200 pt-5 text-sm font-semibold text-blue-600 dark:border-gray-800 dark:text-blue-400">{label('Открыть инструкции', 'Open guides')}<ArrowRight className="size-4" /></span>
            </Link>)}
          </div>
          <div className="mb-4 mt-12 flex items-center gap-2 text-sm font-medium text-gray-500 dark:text-gray-400"><Clock3 className="size-4" />{label('Документация в разработке', 'Documentation in development')}</div>
          <div className="grid gap-3 lg:grid-cols-3">{upcoming.map(product => <Link key={product.id} to={'/docs/' + product.id} className="flex items-center gap-3 rounded-2xl border border-gray-200 p-5 transition-colors hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900"><span className="w-12 shrink-0"><ProductMark product={product} /></span><span className="min-w-0 flex-1 font-medium">{name(product.id)}</span><ArrowRight className="size-4 shrink-0 text-gray-400" /></Link>)}</div>

        </DocsContent>
      </div>
    </div>
  )
}
