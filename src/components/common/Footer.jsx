import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { HashLink } from 'react-router-hash-link'
import { Heart, ExternalLink, ArrowUp, Mail, Clock } from 'lucide-react'
import Logo from './Logo'
import DonateModal from './DonateModal'
import { socialIcons, socialHoverStyles } from './SocialIcons'
import config from '../../config'
import { products } from '../../data/products'
import { androidAttribution } from '../../data/platformMarks'
import { useTranslation } from '../../i18n'
import { scrollWithOffset, scrollToTop } from '../../utils/scroll'

function ScrollToTopButton({ footerRef }) {
  const { t } = useTranslation()
  const [isVisible, setIsVisible] = useState(false)
  useEffect(() => {
    const update = () => setIsVisible(window.scrollY > 500 && (footerRef.current?.getBoundingClientRect().top ?? Infinity) > window.innerHeight)
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => { window.removeEventListener('scroll', update); window.removeEventListener('resize', update) }
  }, [footerRef])
  // Footer has its own in-flow action, so this never covers a legal link.
  return isVisible && <button type="button" data-floating-scroll-top onClick={scrollToTop}
    className="site-focus site-primary-action fixed bottom-4 right-4 z-10 grid size-11 place-items-center rounded-full shadow-lg shadow-blue-500/20 transition-colors sm:bottom-6 sm:right-6"
    aria-label={t('common.scrollTop')}><ArrowUp className="size-5" aria-hidden="true" /></button>
}

function SocialIcon({ link }) {
  const Icon = socialIcons[link.name] || ExternalLink
  return <a href={link.href} target="_blank" rel="noopener noreferrer" aria-label={link.name}
    className={`site-focus grid size-11 shrink-0 place-items-center rounded-xl border border-gray-200 bg-white text-gray-600 xl:size-12 xl:border-transparent xl:bg-gray-100 dark:xl:bg-gray-800/80 transition-colors hover:bg-gray-100 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800 ${socialHoverStyles[link.name] || ''}`}>
    <Icon className="size-5 xl:size-6" aria-hidden="true" />
  </a>
}

function FooterLink({ item, legal = false }) {
  const { t } = useTranslation()
  const label = item.labelKey ? t(item.labelKey) : item.name
  const classes = `site-focus -mx-1.5 flex min-w-0 items-center gap-1.5 rounded-lg px-1.5 py-1 text-sm leading-5 text-gray-600 transition-colors hover:text-blue-700 dark:text-gray-400 dark:hover:text-blue-300 ${legal ? 'min-h-11 md:min-h-9' : 'min-h-10 md:min-h-8'}`
  const content = <><span className="min-w-0 break-words">{label}</span>{item.external && <ExternalLink className="size-3 shrink-0 opacity-60" aria-hidden="true" />}</>
  if (item.external) return <a href={item.href} target="_blank" rel="noopener noreferrer" className={classes}>{content}</a>
  if (item.isAnchor) return <HashLink smooth to={item.href} scroll={scrollWithOffset} className={classes}>{content}</HashLink>
  return <Link to={item.href} className={classes}>{content}</Link>
}

function LinkSection({ title, links, wide = false }) {
  return <nav aria-label={title} className={`min-w-0 ${wide ? 'col-span-2 md:col-span-1' : ''}`}>
    <h3 className="mb-2 text-sm font-semibold text-gray-900 dark:text-white xl:mb-4 xl:flex xl:items-center xl:gap-2 xl:before:block xl:before:h-4 xl:before:w-1 xl:before:shrink-0 xl:before:rounded-full xl:before:bg-blue-600 dark:xl:before:bg-blue-400">{title}</h3>
    <ul className={wide ? 'grid grid-cols-2 gap-x-5 md:grid-cols-1 xl:gap-y-1' : ''}>
      {links.map(link => <li key={link.href} className="min-w-0"><FooterLink item={link} /></li>)}
    </ul>
  </nav>
}

function BrandSection({ onDonateClick, isDonateOpen, latestVersion }) {
  const { t } = useTranslation()
  return <div data-footer-brand className="col-span-2 grid min-w-0 gap-4 md:col-span-3 md:grid-cols-2 md:items-start md:gap-6 xl:col-span-2 xl:grid-cols-1 xl:gap-6">
    <div>
      <div className="mb-3 flex items-center gap-3 xl:mb-6">
        <Link to="/" aria-label={config.app.name} className="site-focus grid size-11 shrink-0 place-items-center rounded-xl bg-[#0077ff] xl:size-14 xl:rounded-2xl"><Logo className="size-6 text-white xl:size-8" /></Link>
        <div className="min-w-0">
          <Link to="/" className="site-focus block rounded-md text-lg font-bold leading-tight xl:text-xl text-gray-900 hover:text-blue-700 dark:text-white dark:hover:text-blue-300">{config.app.name}</Link>
          <Link to="/browser/changelog" className="site-focus block rounded-md text-xs text-gray-600 hover:text-blue-700 dark:text-gray-400 dark:hover:text-blue-300">{latestVersion}</Link>
        </div>
      </div>
      <p className="max-w-xs text-sm leading-relaxed text-gray-600 dark:text-gray-400">{t('ecosystem.footerDescription')}</p>
    </div>
    <div className="min-w-0 space-y-3">
      <div className="text-sm text-gray-600 dark:text-gray-400">
        <a href={`mailto:${config.app.email}`} className="site-focus flex min-h-10 w-fit min-w-0 items-center gap-2 rounded-lg hover:text-blue-700 dark:hover:text-blue-300 md:min-h-8"><Mail className="size-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" /><span className="break-all xl:break-normal">{config.app.email}</span></a>
        <p className="flex items-center gap-2 leading-6"><Clock className="size-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />{t('footer.support247')}</p>
      </div>
      <button type="button" data-donate-trigger aria-haspopup="dialog" aria-controls="donate-dialog" aria-expanded={isDonateOpen} onClick={onDonateClick}
        className="site-focus inline-flex min-h-11 max-w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-400/25 dark:bg-rose-500/10 dark:text-rose-200 dark:hover:bg-rose-500/20 xl:border-transparent xl:bg-rose-600 xl:px-6 xl:py-3 xl:text-white xl:shadow-md xl:shadow-rose-500/15 xl:hover:bg-rose-700 dark:xl:border-transparent dark:xl:bg-rose-600 dark:xl:text-white dark:xl:hover:bg-rose-700">
        <Heart className="size-4 shrink-0 xl:size-5" aria-hidden="true" />{t('common.support')}
      </button>
    </div>
  </div>
}

function BottomBar({ currentYear, latestVersion }) {
  const { t, lang } = useTranslation()
  return <div className="border-t border-gray-200 py-5 dark:border-gray-800">
    <p className="mb-4 text-xs leading-relaxed text-gray-600 dark:text-gray-400">Android is a trademark of Google LLC. {androidAttribution} <a className="site-focus rounded-sm underline underline-offset-2 hover:text-blue-700 dark:hover:text-blue-300" href="/products/platforms/NOTICE.md">{lang === 'ru' ? 'Источники и лицензии логотипов' : 'Logo sources and licenses'}</a>.</p>
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:flex-wrap">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600 dark:text-gray-400">
        <p>© {currentYear} {config.app.name}</p>
        <Link to="/browser/changelog" className="site-focus rounded-md hover:text-blue-700 dark:hover:text-blue-300">{latestVersion}</Link>
        <p className="flex items-center gap-1">{t('footer.madeWithPre')}<Heart className="size-3.5 fill-rose-500 text-rose-500" aria-hidden="true" />{t('footer.madeWithPost')}</p>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5">
        {config.navigation.footer.legal.map(item => <FooterLink key={item.href} item={item} legal />)}
        <button type="button" data-footer-scroll-top onClick={scrollToTop} className="site-focus flex min-h-11 items-center gap-1.5 rounded-lg text-sm font-medium text-gray-600 hover:text-blue-700 dark:text-gray-400 dark:hover:text-blue-300 md:min-h-9"><ArrowUp className="size-4" aria-hidden="true" />{t('common.scrollTop')}</button>
      </div>
    </div>
  </div>
}

export default function Footer({ seamless = false }) {
  const { t } = useTranslation()
  const [isDonateOpen, setIsDonateOpen] = useState(false)
  const footerRef = useRef(null)
  const latestVersion = t('docsPage.currentVersion', { version: config.app.version })
  const { footer } = config.navigation
  const linkSections = [
    { title: t('ecosystem.products'), links: products },
    { title: t('ecosystem.extensionResources'), links: footer.product },
    { title: t('ecosystem.projectLinks'), links: [...footer.resources, ...footer.community], wide: true },
  ]
  return <>
    <footer ref={footerRef} className={seamless ? 'relative' : 'relative border-t border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-950 xl:bg-gradient-to-b xl:from-gray-50 xl:to-gray-100 dark:xl:from-gray-900 dark:xl:to-gray-950'}>
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 border-b border-gray-200 py-6 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between sm:py-7 xl:gap-6 xl:py-8">
          <div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-white xl:text-lg">{t('footer.newsletterTitle')}</h3>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{t('footer.newsletterSubtitle')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 xl:gap-3">{config.social.map(link => <SocialIcon key={link.name} link={link} />)}</div>
        </div>
        <div data-footer-grid className="grid grid-cols-2 gap-x-5 gap-y-7 py-8 md:grid-cols-3 md:gap-x-7 md:gap-y-8 md:py-10 xl:grid-cols-5 xl:gap-x-8 xl:gap-y-12 xl:py-16">
          <BrandSection onDonateClick={() => setIsDonateOpen(true)} isDonateOpen={isDonateOpen} latestVersion={latestVersion} />
          {linkSections.map(section => <LinkSection key={section.title} {...section} />)}
        </div>
        <BottomBar currentYear={new Date().getFullYear()} latestVersion={latestVersion} />
      </div>
    </footer>
    <ScrollToTopButton footerRef={footerRef} />
    <DonateModal isOpen={isDonateOpen} onClose={() => setIsDonateOpen(false)} />
  </>
}
