import FloatingMenu from './FloatingMenu'
import { ProductMark } from '../home/ProductArtwork'
import { ChevronDown, Check } from 'lucide-react'
import { useState, useEffect, useLayoutEffect, useCallback, useMemo, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { HashLink } from 'react-router-hash-link'
import { motion, AnimatePresence, useScroll, useSpring, useReducedMotion } from 'framer-motion'
import {
  ChevronRight,
  Sparkles,
  ExternalLink,
  X,
  Zap,
  ArrowRight
} from 'lucide-react'
import ThemeToggle from './ThemeToggle'
import LanguageSwitcher from './LanguageSwitcher'
import InstallButton from './InstallButton'
import Logo from './Logo'
import { socialIcons } from './SocialIcons'
import config from '../../config'
import { products } from '../../data/products'
import { useTranslation } from '../../i18n'
import { useExtension } from '../../hooks/useExtension'
import { scrollWithOffset, getActiveSection, scrollToTop } from '../../utils/scroll'

const SCROLL_THRESHOLD = 50

// Маршруты, на которых глобальная шапка не рендерится — у них своя
// детальная шапка (DetailNavbar) с собственным прогрессбаром.
// Раньше глобальный Header и inline-навбар этих страниц оба сидели
// fixed top-0 z-50 и перекрывали друг друга.
const DETAIL_ROUTES = /^\/themes\/[^/]+$|^\/theme\/[^/]+$/

function ProgressBar() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  })

  return (
    <motion.div
      className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-[#0077ff] to-blue-600 origin-left"
      style={{ scaleX }}
    />
  )
}

function HeaderLogo({ isScrolled, isHomePage }) {
  const { t } = useTranslation()
  const handleLogoClick = (e) => {
    if (isHomePage) {
      e.preventDefault()
      scrollToTop()
    }
  }

  return (
    <Link to="/" onClick={handleLogoClick} className="site-focus flex min-h-11 items-center gap-3 rounded-xl group">
      <motion.div
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="relative"
      >
        <div className="absolute inset-0 bg-blue-500/20 rounded-xl blur-lg opacity-0 group-hover:opacity-100 transition-opacity duration-150" />
        <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-[#0077ff] to-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/25">
          <Logo className="w-5 h-5 text-white" />
        </div>
      </motion.div>
      
      {/* Фиксированная высота контейнера */}
      <div className="flex flex-col justify-center h-10">
        <span className="text-xl font-bold text-gray-900 dark:text-white leading-tight">
          {config.app.name}
        </span>
        {/* Tagline всегда занимает место, просто невидим */}
        <span 
          className={`
            text-[10px] text-gray-500 dark:text-gray-400 leading-tight
            transition-opacity duration-200
            ${isScrolled ? 'opacity-100' : 'opacity-0'}
          `}
        >
          {t('ecosystem.tagline')}
        </span>
      </div>
    </Link>
  )
}

function NavItem({ item, isActive }) {
  const { t } = useTranslation()
  const label = item.labelKey ? t(item.labelKey) : item.name
  const baseClasses = `site-focus relative px-4 py-2 text-sm font-medium rounded-full transition-colors duration-200 ${
    isActive
      ? 'text-white'
      : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
  }`

  const content = (
    <>
      {isActive && (
        <motion.div
          layoutId="activeNav"
          className="absolute inset-0 site-primary-action rounded-full"
          transition={{ type: 'spring', stiffness: 500, damping: 35 }}
        />
      )}
      <span className="relative z-10">{label}</span>
    </>
  )

  if (item.external) {
    return (
      <a
        href={item.href}
        target="_blank"
        rel="noopener noreferrer"
        className={baseClasses}
      >
        <span className="relative z-10 flex items-center gap-1">
          {label}
          <ExternalLink className="w-3 h-3" />
        </span>
      </a>
    )
  }

  if (item.isAnchor) {
    return (
      <HashLink to={item.href} scroll={scrollWithOffset} className={baseClasses} aria-current={isActive ? 'location' : undefined}>
        {content}
      </HashLink>
    )
  }

  return (
    <Link to={item.href} className={baseClasses} aria-current={isActive ? 'page' : undefined}>
      {content}
    </Link>
  )
}

function ProductsMenu({ pathname, sectionActive }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const close = useCallback(() => setOpen(false), [])
  const active = products.some(product => product.href === pathname)
  const parentOnly = active && sectionActive

  useEffect(close, [pathname, close])

  return (
    <div ref={ref}>
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-controls="products-menu" data-products-menu-trigger data-product-current={active || undefined}
        onClick={() => setOpen(value => !value)}
        className={`site-focus flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${active && !parentOnly ? 'site-primary-action' : parentOnly ? 'text-blue-700 hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-500/10' : 'text-gray-700 hover:bg-white dark:text-gray-200 dark:hover:bg-gray-700'}`}>
        {t('ecosystem.products')}<ChevronDown className={`size-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <FloatingMenu align="left" id="products-menu" label={t('ecosystem.products')} open={open} onClose={close} anchorRef={ref}>
        <div className="space-y-1">
          {products.map(product => (
            <Link key={product.id} to={product.href} role="menuitem" onClick={close}
              aria-current={pathname === product.href ? 'page' : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors ${pathname === product.href ? 'bg-blue-50 dark:bg-blue-900/20' : 'hover:bg-gray-100 dark:hover:bg-gray-800'}`}>
              <span className="w-12 shrink-0"><ProductMark product={product} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-gray-900 dark:text-white">{t(product.labelKey)}</span>
                <span className="block text-xs text-gray-500 dark:text-gray-400">{t('ecosystem.status.' + product.status)}</span>
              </span>
              {pathname === product.href && <Check className="size-4 text-blue-500" />}
            </Link>
          ))}
        </div>
      </FloatingMenu>
    </div>
  )
}

function AnnouncementBar({ isVisible, latestVersion }) {
  const { t } = useTranslation()
  const reduced = useReducedMotion()
  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={reduced ? false : { height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.2 }}
          className="overflow-hidden"
        >
          <div className="hidden xl:block bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-600 text-white text-center py-2 text-sm">
            <Link to="/browser/changelog" className="inline-flex items-center gap-2 hover:underline group">
              <Sparkles className="w-4 h-4" />
              <span>{t('docsPage.currentVersion', { version: config.app.version })}</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function MenuButton({ isOpen, onClick }) {
  const { t } = useTranslation()
  return (
    <motion.button
      type="button" onClick={onClick}
      whileTap={{ scale: 0.95 }}
      className={`site-focus site-header-control relative rounded-xl transition-colors duration-150 ${
        isOpen ? 'bg-gray-200 dark:bg-gray-700' : 'hover:bg-gray-100 dark:hover:bg-gray-800'
      }`}
      aria-label={t('header.menu')}
      aria-haspopup="dialog" aria-controls="mobile-navigation"
      aria-expanded={isOpen}
    >
      <div className="w-5 h-5 relative flex flex-col justify-center items-center">
        <motion.span
          className="absolute w-5 h-0.5 bg-gray-900 dark:bg-white rounded-full"
          animate={{ rotate: isOpen ? 45 : 0, y: isOpen ? 0 : -4 }}
          transition={{ duration: 0.2 }}
        />
        <motion.span
          className="absolute w-5 h-0.5 bg-gray-900 dark:bg-white rounded-full"
          animate={{ opacity: isOpen ? 0 : 1 }}
          transition={{ duration: 0.2 }}
        />
        <motion.span
          className="absolute w-5 h-0.5 bg-gray-900 dark:bg-white rounded-full"
          animate={{ rotate: isOpen ? -45 : 0, y: isOpen ? 0 : 4 }}
          transition={{ duration: 0.2 }}
        />
      </div>
    </motion.button>
  )
}

function MobileNavItem({ item, isActive, onClick }) {
  const { t } = useTranslation()
  const label = item.labelKey ? t(item.labelKey) : item.name
  const baseClasses = `site-focus w-full flex min-h-11 items-center justify-between gap-2 px-3 py-2 rounded-xl text-base font-medium transition-colors ${
    isActive
      ? 'bg-blue-500/10 text-blue-700 dark:text-blue-300'
      : 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-900 dark:text-white'
  }`

  const content = (
    <>
      <span className="flex min-w-0 items-center gap-3">{item.id && products.some(product => product.id === item.id) && <span className="w-12 shrink-0"><ProductMark product={item} /></span>}<span className="min-w-0">{label}</span></span>
      {item.external ? (
        <ExternalLink className="w-4 h-4 text-gray-400" />
      ) : (
        <ChevronRight className={`w-5 h-5 shrink-0 ${isActive ? 'text-[#0077ff]' : 'text-gray-400'}`} />
      )}
    </>
  )

  if (item.external) {
    return (
      <a href={item.href} target="_blank" rel="noopener noreferrer" className={baseClasses} onClick={onClick}>
        {content}
      </a>
    )
  }

  if (item.isAnchor) {
    return (
      <HashLink to={item.href} scroll={scrollWithOffset} onClick={onClick} className={baseClasses}>
        {content}
      </HashLink>
    )
  }

  return (
    <Link to={item.href} onClick={onClick} className={baseClasses} aria-current={isActive ? 'page' : undefined}>
      {content}
    </Link>
  )
}

function MobileMenu({ isOpen, onClose, navigation, activeSection, pathname }) {
  const { t } = useTranslation()
  const dialog = useRef(null), closeButton = useRef(null)
  const checkIsActive = item => item.isAnchor
    ? activeSection === (item.sectionId || item.href.split('#')[1])
    : pathname === item.href

  // Native top-layer modal makes the background inert, supports Escape and
  // restores focus to the opener. Keep any unrelated pre-existing scroll lock.
  useLayoutEffect(() => {
    if (!isOpen || !dialog.current) return
    const node = dialog.current
    const previousOverflow = document.body.style.overflow
    if (!node.open) node.showModal()
    document.body.style.overflow = 'hidden'
    closeButton.current?.focus({ preventScroll: true })
    return () => {
      if (node.open) node.close()
      document.body.style.overflow = previousOverflow
    }
  }, [isOpen])

  return <dialog ref={dialog} id="mobile-navigation" data-site-menu aria-label={t('header.menu')}
    onCancel={event => {event.preventDefault();onClose()}}
    onClick={event => {if(event.target === event.currentTarget) onClose()}}
    className="site-mobile-dialog bg-white text-gray-900 dark:bg-gray-900 dark:text-white xl:hidden">
    {isOpen && <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-200 px-4 py-3 dark:border-gray-800">
        <Link to="/" onClick={onClose} className="site-focus flex min-w-0 items-center gap-3 rounded-xl">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#0077ff]"><Logo className="size-5 text-white" /></div>
          <div className="min-w-0">
            <span className="block text-xl font-bold leading-tight">{config.app.name}</span>
            <span className="block text-xs text-gray-500 dark:text-gray-400">{t('docsPage.currentVersion', {version:config.app.version})}</span>
          </div>
        </Link>
        <button ref={closeButton} type="button" aria-label={t('header.closeMenu')} onClick={onClose}
          className="site-focus site-header-control rounded-xl text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800">
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>
      <nav aria-label={t('header.menu')} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4">
        <p className="mb-1 px-3 text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">{t('ecosystem.products')}</p>
        <div className="mb-4 space-y-0.5">
          {products.map(product => <MobileNavItem key={product.id} item={product} isActive={pathname === product.href} onClick={onClose} />)}
        </div>
        <div className="space-y-0.5 border-t border-gray-200 pt-3 dark:border-gray-800">
          {navigation.map(item => <MobileNavItem key={item.name} item={item} isActive={checkIsActive(item)} onClick={onClose} />)}
        </div>
        <div className="mt-4 border-t border-gray-200 pt-4 dark:border-gray-800">
          <div className="mb-2 flex items-center justify-between gap-3 px-3">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">{t('header.community')}</p>
            <LanguageSwitcher />
          </div>
          {config.social.map(link => {
            const Icon = socialIcons[link.name] || ExternalLink
            return <a key={link.name} href={link.href} target="_blank" rel="noopener noreferrer"
              className="site-focus flex min-h-11 items-center justify-between gap-3 rounded-xl px-3 py-2 text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 transition-colors">
              <span className="flex min-w-0 items-center gap-3"><Icon className="size-5 shrink-0" aria-hidden="true" /><span>{link.name}</span></span>
              <ExternalLink className="size-4 shrink-0 opacity-50" aria-hidden="true" />
            </a>
          })}
        </div>
      </nav>
      <div className="site-mobile-menu-footer shrink-0 border-t border-gray-200 px-4 pt-3 dark:border-gray-800">
        <InstallButton block dropUp label={t('common.installFree')} />
        <p className="mt-2 text-center text-xs text-gray-500 dark:text-gray-400"><Zap className="mr-1 inline size-3" aria-hidden="true" />{t('header.freeBrowsers')}</p>
      </div>
    </div>}
  </dialog>
}

export default function Header() {
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [activeSection, setActiveSection] = useState('')

  const { t } = useTranslation()
  const location = useLocation()
  const navigation = useMemo(() => location.pathname === '/browser'
    ? config.navigation.main
    : config.navigation.footer.product.filter(item => ['/themes', '/docs', '/news'].includes(item.href)),
  [location.pathname])
  const isHomePage = location.pathname === '/'
  const isDetailRoute = DETAIL_ROUTES.test(location.pathname)

  const latestVersion = config.app.version

  const { detected, version: extensionVersion } = useExtension()

  useEffect(() => {
    let ticking = false

    const handleScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          setIsScrolled(window.scrollY > SCROLL_THRESHOLD)
          
          if (location.pathname === '/browser') {
            const sectionIds = navigation
              .filter(item => item.isAnchor)
              .map(item => item.sectionId || item.href.split('#')[1])
            
            setActiveSection(getActiveSection(sectionIds) || '')
          }
          
          ticking = false
        })
        ticking = true
      }
    }
    
    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    
    return () => window.removeEventListener('scroll', handleScroll)
  }, [location.pathname, navigation])

  useEffect(() => {
    if (location.pathname !== '/browser') setActiveSection('')
  }, [location.pathname])

  useEffect(() => {
    setIsMobileMenuOpen(false)
  }, [location.pathname, location.hash])

  useEffect(() => {
    const query = window.matchMedia('(min-width: 1280px)')
    const closeOnDesktop = () => { if (query.matches) setIsMobileMenuOpen(false) }
    query.addEventListener('change', closeOnDesktop)
    return () => query.removeEventListener('change', closeOnDesktop)
  }, [])

  const checkIsActive = useCallback((item) => {
    if (item.isAnchor) {
      return activeSection === (item.sectionId || item.href.split('#')[1])
    }
    return location.pathname === item.href
  }, [location.pathname, activeSection])

  // Бар «новая версия» скрываем если расширение уже установлено актуальной версии
  const extensionIsUpToDate = detected === true && extensionVersion === latestVersion
  const showAnnouncementBar = !isScrolled && ['/', '/browser'].includes(location.pathname) && !extensionIsUpToDate

  // Детальные страницы рендерят собственный DetailNavbar — глобальная шапка
  // им не нужна (и раньше визуально конфликтовала: оба элемента fixed top-0 z-50).
  if (isDetailRoute) return null

  return (
    <>
      <header 
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-150 ${
          isScrolled ? 'bg-white/90 dark:bg-gray-950/90 backdrop-blur-xl shadow-sm' : ''
        }`}
      >
        <AnnouncementBar isVisible={showAnnouncementBar} latestVersion={latestVersion} />

        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-20">
            <HeaderLogo isScrolled={isScrolled} isHomePage={isHomePage} />

            <div className="hidden xl:flex items-center">
              <div className="flex items-center gap-0.5 bg-gray-100/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-full p-1.5">
                <ProductsMenu pathname={location.pathname} sectionActive={navigation.some(checkIsActive)} />
                {navigation.map((item) => (
                  <NavItem key={item.name} item={item} isActive={checkIsActive(item)} />
                ))}
              </div>
            </div>

            <div className="hidden xl:flex items-center gap-3">
              <LanguageSwitcher />
              <ThemeToggle />
              <InstallButton size="sm" label={t('common.install')} />
            </div>

            <div className="flex xl:hidden items-center gap-2">
              <ThemeToggle />
              <MenuButton isOpen={isMobileMenuOpen} onClick={() => setIsMobileMenuOpen(prev => !prev)} />
            </div>
          </div>
        </nav>

        {isScrolled && <ProgressBar />}
      </header>

      <MobileMenu
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        navigation={navigation}
        activeSection={activeSection}
        pathname={location.pathname}
      />
    </>
  )
}
