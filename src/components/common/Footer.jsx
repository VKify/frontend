import { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { HashLink } from 'react-router-hash-link'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Heart, 
  ExternalLink, 
  ArrowUp,
  Sparkles,
  Mail,
  Clock
} from 'lucide-react'
import Logo from './Logo'
import DonateModal from './DonateModal'
import { socialIcons, socialHoverStyles } from './SocialIcons'
import config from '../../config'
import { products } from '../../data/products'
import { androidAttribution } from '../../data/platformMarks'
import { useTranslation } from '../../i18n'
import { scrollWithOffset, scrollToTop } from '../../utils/scroll'

function AnimatedBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <motion.div 
        animate={{ 
          x: [0, 30, 0],
          y: [0, -20, 0],
          scale: [1, 1.1, 1],
        }}
        transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-40 -right-40 w-96 h-96 bg-blue-500/10 dark:bg-blue-500/5 rounded-full blur-3xl" 
      />
      <motion.div 
        animate={{ 
          x: [0, -20, 0],
          y: [0, 30, 0],
          scale: [1, 1.2, 1],
        }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
        className="absolute -bottom-40 -left-40 w-96 h-96 bg-purple-500/10 dark:bg-purple-500/5 rounded-full blur-3xl" 
      />
      <motion.div 
        animate={{ 
          x: [0, 15, 0],
          y: [0, 15, 0],
        }}
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-cyan-500/5 rounded-full blur-3xl" 
      />
      
      <div 
        className="absolute inset-0 opacity-[0.02] dark:opacity-[0.03]"
        style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
          backgroundSize: '40px 40px',
        }}
      />
    </div>
  )
}

function ScrollToTopButton() {
  const { t } = useTranslation()
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const toggleVisibility = () => {
      setIsVisible(window.scrollY > 500)
    }
    window.addEventListener('scroll', toggleVisibility)
    return () => window.removeEventListener('scroll', toggleVisibility)
  }, [])

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.button
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.5 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={scrollToTop}
          className="fixed bottom-8 right-8 z-10 p-3 bg-[#0077ff] text-white rounded-full shadow-lg shadow-blue-500/30 hover:shadow-blue-500/50 transition-shadow"
          aria-label={t('common.scrollTop')}
        >
          <ArrowUp className="w-5 h-5" />
        </motion.button>
      )}
    </AnimatePresence>
  )
}

function SocialIcon({ link, size = 'md' }) {
  const IconComponent = socialIcons[link.name]
  const hoverStyle = socialHoverStyles[link.name] || ''

  const sizeClasses = {
    sm: 'p-2 w-9 h-9',
    md: 'p-2.5 w-10 h-10',
    lg: 'p-3 w-12 h-12',
  }
  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
  }

  // Чистый CSS-hover вместо motion.a с whileHover — Framer Motion spring
  // конфликтовал с CSS transition-all и оставлял «залипший» transform.
  return (
    <a
      href={link.href}
      target="_blank"
      rel="noopener noreferrer"
      className={`
        ${sizeClasses[size]}
        rounded-xl bg-gray-100 dark:bg-gray-800/80
        text-gray-500 dark:text-gray-400
        hover:bg-gray-200 dark:hover:bg-gray-700
        hover:scale-110 active:scale-95
        transition-transform duration-150
        flex items-center justify-center
        group relative overflow-hidden
        ${hoverStyle}
      `}
      aria-label={link.name}
    >
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150 bg-gradient-to-br from-blue-500/10 to-purple-500/10" />
      {IconComponent ? (
        <IconComponent className={`${iconSizes[size]} relative z-10`} />
      ) : (
        <ExternalLink className={`${iconSizes[size]} relative z-10`} />
      )}
    </a>
  )
}

function FooterLink({ item }) {
  const { t } = useTranslation()
  const [isHovered, setIsHovered] = useState(false)
  const label = item.labelKey ? t(item.labelKey) : item.name

  const baseClasses = `
    relative inline-flex items-center gap-1 text-sm 
    text-gray-600 dark:text-gray-400 
    hover:text-[#0077ff] dark:hover:text-[#0077ff] 
    transition-colors duration-150
  `

  const underline = (
    <motion.span 
      className="absolute -bottom-0.5 left-0 h-px bg-[#0077ff]"
      initial={{ width: 0 }}
      animate={{ width: isHovered ? '100%' : 0 }}
      transition={{ duration: 0.3 }}
    />
  )

  if (item.external) {
    return (
      <a
        href={item.href}
        target="_blank"
        rel="noopener noreferrer"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`${baseClasses} group`}
      >
        <span className="relative">
          {label}
          {underline}
        </span>
        <ExternalLink className="w-3 h-3 opacity-0 -translate-y-0.5 group-hover:opacity-50 group-hover:translate-y-0 transition-all duration-150" />
      </a>
    )
  }

  if (item.isAnchor) {
    return (
      <HashLink
        smooth
        to={item.href}
        scroll={scrollWithOffset}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={baseClasses}
      >
        <span className="relative">
          {label}
          {underline}
        </span>
      </HashLink>
    )
  }

  return (
    <Link
      to={item.href}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={baseClasses}
    >
      <span className="relative">
        {label}
        {underline}
      </span>
    </Link>
  )
}

function LinkSection({ title, links, wide = false }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
        <span className="w-1 h-4 bg-gradient-to-b from-[#0077ff] to-blue-600 rounded-full" />
        {title}
      </h3>
      <ul className={wide ? "grid grid-cols-2 gap-x-6 gap-y-3 lg:grid-cols-1" : "space-y-3"}>
        {links.map((link) => (
          <motion.li 
            key={link.name}
            initial={{ opacity: 0, x: -10 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.3 }}
          >
            <FooterLink item={link} />
          </motion.li>
        ))}
      </ul>
    </div>
  )
}

function DonateButton({ onClick }) {
  const { t } = useTranslation()
  const [isHovered, setIsHovered] = useState(false)

  return (
    <motion.button
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="relative inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-pink-500 to-rose-500 text-white rounded-2xl font-medium shadow-lg shadow-pink-500/25 hover:shadow-pink-500/40 transition-all duration-150 overflow-hidden group"
    >
      <motion.div
        className="absolute inset-0 bg-gradient-to-r from-rose-500 to-pink-600"
        initial={{ x: '100%' }}
        animate={{ x: isHovered ? 0 : '100%' }}
        transition={{ duration: 0.3 }}
      />
      
      <motion.div
        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12"
        animate={{ x: ['-200%', '200%'] }}
        transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
      />
      
      <motion.div
        animate={{ scale: isHovered ? [1, 1.2, 1] : 1 }}
        transition={{ duration: 0.5 }}
        className="relative z-10"
      >
        <Heart className="w-5 h-5" fill={isHovered ? 'currentColor' : 'none'} />
      </motion.div>
      <span className="relative z-10">{t('common.support')}</span>
      
      <AnimatePresence>
        {isHovered && (
          <motion.div
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0 }}
            className="absolute -right-1 -top-1"
          >
            <Sparkles className="w-4 h-4 text-yellow-300" />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.button>
  )
}

function BrandSection({ onDonateClick, latestVersion }) {
  const { t } = useTranslation()
  return (
    <div className="col-span-2 md:col-span-1 lg:col-span-2">
      <div className="inline-flex items-center gap-3 mb-6 group">
        <Link to="/">
          <motion.div 
            whileHover={{ rotate: 5, scale: 1.05 }}
            transition={{ type: 'spring', stiffness: 300 }}
            className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-[#0077ff] to-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/30 group-hover:shadow-blue-500/50 transition-shadow"
          >
            <div className="absolute inset-0 rounded-2xl bg-blue-500 blur-xl opacity-0 group-hover:opacity-50 transition-opacity" />
            <Logo className="w-8 h-8 text-white relative z-10" />
          </motion.div>
        </Link>
        <div>
          <Link 
            to="/"
            className="text-xl font-bold text-gray-900 dark:text-white block hover:text-[#0077ff] transition-colors"
          >
            {config.app.name}
          </Link>
          <Link 
            to="/browser/changelog"
            className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 hover:text-[#0077ff] transition-colors"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            {latestVersion}
          </Link>
        </div>
      </div>
      
      <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed max-w-xs mb-6">
        {t('ecosystem.footerDescription')}
      </p>

      <div className="space-y-2 mb-6">
        <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
          <Mail className="w-4 h-4 text-[#0077ff]" />
          <a href={`mailto:${config.app.email}`} className="hover:text-[#0077ff] transition-colors">
            {config.app.email}
          </a>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
          <Clock className="w-4 h-4 text-[#0077ff]" />
          <span>{t('footer.support247')}</span>
        </div>
      </div>

      <DonateButton onClick={onDonateClick} />

    </div>
  )
}

function BottomBar({ currentYear, latestVersion }) {
  const { t, lang } = useTranslation()
  return (
    <div className="py-6 border-t border-gray-200/50 dark:border-gray-800/50">
      <p className="mb-4 text-[11px] leading-relaxed text-gray-600 dark:text-gray-400">Android is a trademark of Google LLC. {androidAttribution} <a className="underline underline-offset-2 hover:text-blue-600 dark:hover:text-blue-300" href="/products/platforms/NOTICE.md">{lang === 'ru' ? 'Источники и лицензии логотипов' : 'Logo sources and licenses'}</a>.</p>
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-2">
          <p className="text-sm text-gray-500 dark:text-gray-500">
            © {currentYear} {config.app.name}
          </p>
          <span className="hidden sm:block text-gray-300 dark:text-gray-700">•</span>
          <Link 
            to="/browser/changelog"
            className="text-sm text-gray-500 dark:text-gray-500 hover:text-[#0077ff] transition-colors"
          >
            {latestVersion}
          </Link>
          <span className="hidden sm:block text-gray-300 dark:text-gray-700">•</span>
          <p className="text-sm text-gray-500 dark:text-gray-500 flex items-center gap-1">
            {t('footer.madeWithPre')}
            <motion.span
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 1, repeat: Infinity, repeatDelay: 1 }}
            >
              <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500" />
            </motion.span>
            {t('footer.madeWithPost')}
          </p>
        </div>
        
        <div className="flex flex-wrap justify-center gap-x-5 gap-y-2">
          {config.navigation.footer.legal.map(item => <FooterLink key={item.href} item={item} />)}
        </div>
      </div>
    </div>
  )
}

export default function Footer({ seamless = false }) {
  const { t } = useTranslation()
  const [isDonateOpen, setIsDonateOpen] = useState(false)
  const currentYear = useMemo(() => new Date().getFullYear(), [])

  const latestVersion = t('docsPage.currentVersion', { version: config.app.version })

  const { footer } = config.navigation

  const linkSections = useMemo(() => [
    { title: t('ecosystem.products'), links: products },
    { title: t('ecosystem.extensionResources'), links: footer.product },
    { title: t('ecosystem.projectLinks'), links: [...footer.resources, ...footer.community], wide: true },
  ], [footer, t])

  return (
    <>
      <footer className={seamless ? 'relative' : 'relative bg-gradient-to-b from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-950 border-t border-gray-200/50 dark:border-gray-800/50'}>
        {!seamless && <AnimatedBackground />}

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="py-8 border-b border-gray-200/50 dark:border-gray-800/50"
          >
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="text-center md:text-left">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                  {t('footer.newsletterTitle')}
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {t('footer.newsletterSubtitle')}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {config.social.map((link) => (
                  <SocialIcon key={link.name} link={link} size="lg" />
                ))}
              </div>
            </div>
          </motion.div>

          <div className="py-12 md:py-16">
            <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-5 gap-x-8 gap-y-12">
              <BrandSection 
                onDonateClick={() => setIsDonateOpen(true)} 
                latestVersion={latestVersion}
              />

              {linkSections.map((section, index) => (
                <motion.div
                  key={section.title}
                  className={section.wide ? "col-span-2 lg:col-span-1" : ""}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                >
                  <LinkSection title={section.title} links={section.links} wide={section.wide} />
                </motion.div>
              ))}
            </div>
          </div>

          <BottomBar currentYear={currentYear} latestVersion={latestVersion} />
        </div>
      </footer>

      <ScrollToTopButton />
      <DonateModal isOpen={isDonateOpen} onClose={() => setIsDonateOpen(false)} />
    </>
  )
}
