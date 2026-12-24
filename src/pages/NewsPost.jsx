import { useLayoutEffect, useRef } from 'react'
import { useParams, Link, useNavigationType } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react'
import SEO from '../components/common/SEO'
import Button from '../components/common/Button'
import NewsCard from '../components/news/NewsCard'
import NewsMeta from '../components/news/NewsMeta'
import config from '../config'
import { getNewsBySlug, news } from '../data/news'
import { useTranslation } from '../i18n'
import { useNewsReturn } from '../hooks/useNewsLocation'

function renderRich(text) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) => part.startsWith('**') && part.endsWith('**') ? <strong key={i} className="font-semibold text-gray-900 dark:text-white">{part.slice(2, -2)}</strong> : part)
}

function Block({ block }) {
  switch (block.type) {
    case 'h2':
      return <h2 className="mb-3 mt-8 text-xl font-bold leading-tight text-gray-900 dark:text-white sm:mt-10 sm:text-2xl">{block.text}</h2>
    case 'ul':
      return <ul className="my-5 list-disc space-y-3 pl-5 text-base leading-relaxed text-gray-700 marker:text-blue-600 dark:text-gray-300 dark:marker:text-blue-400 sm:text-lg">{block.items.map((item, i) => <li key={i} className="pl-1 break-words">{renderRich(item)}</li>)}</ul>
    case 'quote':
      return <blockquote className="my-6 rounded-r-xl border-l-[3px] border-blue-500 bg-blue-50 p-4 text-base font-medium leading-relaxed text-gray-800 dark:bg-blue-500/10 dark:text-gray-200 sm:my-8 sm:p-5 sm:text-lg">{block.text}</blockquote>
    default:
      return <p className="my-4 break-words text-base leading-relaxed text-gray-700 dark:text-gray-300 sm:my-5 sm:text-lg">{renderRich(block.text)}</p>
  }
}

export default function NewsPost() {
  const { t, lang } = useTranslation()
  const { slug } = useParams()
  const { goBack, relatedState } = useNewsReturn()
  const post = getNewsBySlug(slug)
  const heading = useRef(null)
  const navigationType = useNavigationType()
  // Move keyboard/screen-reader focus into a newly opened article, without
  // moving scroll or stealing the saved focus on a history POP.
  useLayoutEffect(() => {
    if (navigationType !== 'POP') heading.current?.focus({ preventScroll: true })
  }, [slug, navigationType])

  if (!post) return <div className="flex min-h-screen items-center justify-center bg-white px-4 pb-16 pt-24 text-center dark:bg-gray-950">
    <SEO title={t('newsPage.notFoundTitle')} description={t('newsPage.notFoundText')} url="/news" locale={lang} robots="noindex, follow" />
    <div><h1 className="mb-3 text-2xl font-bold text-gray-900 dark:text-white sm:text-4xl">{t('newsPage.notFoundTitle')}</h1><p className="mb-6 text-gray-600 dark:text-gray-400">{t('newsPage.notFoundText')}</p><Button to="/news" onClick={goBack} className="gap-2"><ArrowLeft className="size-4" aria-hidden="true" />{t('newsPage.backToList')}</Button></div>
  </div>

  const { date, category, image } = post
  const tr = post.translations[lang] || post.translations.ru
  const ctaHref = post.cta ? (post.cta.href || config.links[post.cta.linkKey]) : null
  const ctaIsInternal = ctaHref?.startsWith('/')
  const related = news.filter(n => n.slug !== post.slug).slice(0, 2)

  return <div className="min-h-screen bg-white pb-16 pt-24 dark:bg-gray-950 sm:pt-28">
    <SEO title={t('newsPage.postSeoTitle', { title: tr.title })} description={t('newsPage.postSeoDescription', { excerpt: tr.excerpt })} image={image} url={`/news/${post.slug}`} type="article" locale={lang} />
    <div className="mx-auto max-w-[52rem] px-4 sm:px-6 lg:px-8">
      <Link to="/news" data-news-back="top" onClick={goBack} className="site-focus mb-4 inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-gray-600 transition-colors hover:text-blue-700 dark:text-gray-400 dark:hover:text-blue-300 sm:mb-5"><ArrowLeft className="size-4" aria-hidden="true" />{t('newsPage.allNews')}</Link>
      <article>
        <header className="mb-6">
          <NewsMeta date={date} category={category} readTime={tr.readTime} />
          <h1 ref={heading} tabIndex={-1} className="mt-4 break-words text-[clamp(1.875rem,5.1vw,3rem)] font-bold leading-tight tracking-tight text-gray-900 dark:text-white">{tr.title}</h1>
          <p className="mt-4 text-base leading-relaxed text-gray-600 dark:text-gray-400 sm:text-lg">{tr.excerpt}</p>
        </header>
        {image && <div className="mb-7 aspect-[1200/630] overflow-hidden rounded-2xl border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-900 sm:mb-9"><img src={image} alt="" width="1200" height="630" className="h-full w-full object-contain" /></div>}
        <div data-news-article-body>{tr.blocks.map((block, i) => <Block key={i} block={block} />)}</div>
        {ctaHref && <div className="mt-8 sm:mt-10" data-news-cta><Button {...(ctaIsInternal ? {to:ctaHref} : {href:ctaHref,target:'_blank',rel:'noopener noreferrer'})} variant="outline" className="group w-full !justify-between gap-4 !rounded-2xl !border-blue-200 !bg-blue-50/70 !p-4 !text-left !text-blue-800 hover:!border-blue-400 hover:!bg-blue-100/70 dark:!border-blue-500/25 dark:!bg-blue-500/10 dark:!text-blue-200 dark:hover:!border-blue-400/60 dark:hover:!bg-blue-500/15 sm:!px-5"><span className="min-w-0 break-words leading-snug">{post.cta.label ? (post.cta.label[lang] || post.cta.label.ru) : t(post.cta.labelKey)}</span><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#0064d4] text-white transition-colors group-hover:bg-[#0054b5]">{ctaIsInternal ? <ArrowRight className="size-5" aria-hidden="true" /> : <ExternalLink className="size-5" aria-hidden="true" />}</span></Button></div>}
      </article>
      {related.length > 0 && <section aria-labelledby="news-related-title" className="mt-10 border-t border-gray-200 pt-7 dark:border-gray-800 sm:mt-12">
        <h2 id="news-related-title" className="mb-4 text-xl font-bold text-gray-900 dark:text-white">{t('newsPage.relatedTitle')}</h2>
        <div className="grid auto-rows-fr gap-4 sm:grid-cols-2">{related.map(n => <NewsCard key={n.slug} post={n} state={relatedState} />)}</div>
      </section>}
      <div className="mt-8 flex justify-center"><Button to="/news" data-news-back="bottom" onClick={goBack} variant="secondary" className="gap-2"><ArrowLeft className="size-4" aria-hidden="true" />{t('newsPage.allNews')}</Button></div>
    </div>
  </div>
}
