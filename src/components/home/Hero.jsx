import EcosystemHeroVisual from './EcosystemHeroVisual'
import { motion, useReducedMotion } from 'framer-motion'
import { HashLink } from 'react-router-hash-link'
import { scrollWithOffset } from '../../utils/scroll'
import { ArrowRight, Download, Sparkles, Shield, Palette, Lock } from 'lucide-react'
import Button from '../common/Button'
import InstallButton from '../common/InstallButton'
import Hero3DCard from './Hero3DCard'
import config from '../../config'
import { useInstall } from '../../hooks/useInstall'
import { availableProducts } from '../../data/products'
import { useTranslation } from '../../i18n'
import { scrollToElement } from '../../utils/scroll'

const features = [
  { Icon: Palette, id: 'themes', color: 'from-purple-500 to-pink-500' },
  { Icon: Shield, id: 'adblock', color: 'from-green-500 to-emerald-500' },
  { Icon: Lock, id: 'privacy', color: 'from-orange-500 to-red-500' },
  { Icon: Download, id: 'download', color: 'from-blue-500 to-cyan-500' },
]

export default function Hero({ ecosystem = false }) {
  const { t } = useTranslation()
  const reduced = useReducedMotion()
  const { handoff } = useInstall()

  if (ecosystem) return (
    <section className="relative isolate overflow-hidden border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_80%_35%,#0077ff18,transparent_72%)] dark:bg-[radial-gradient(ellipse_at_80%_35%,#0077ff28,transparent_72%)]" />
      <div className="mx-auto grid max-w-7xl items-center gap-6 px-4 pb-8 pt-24 sm:px-6 sm:pb-12 sm:pt-28 lg:min-h-[min(700px,82vh)] lg:grid-cols-[0.86fr_1.14fr] lg:gap-10 lg:px-8 lg:pb-16 lg:pt-36">
        <div className="min-w-0">
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-blue-600 dark:text-blue-400">{t('ecosystem.tagline')}</p>
          <h1 className="font-display text-[clamp(2rem,3.8vw,3.9rem)] font-black leading-[1.05] tracking-tight text-gray-950 dark:text-white">{t('ecosystem.hero')}<br /><span className="text-[#0077ff]">{t('ecosystem.heroAccent')}</span></h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-gray-600 dark:text-gray-300 sm:text-lg">{t('ecosystem.subtitle')}</p>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 sm:mt-6">
            {features.map(({ Icon, id }) => <span key={id} className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 sm:text-sm"><Icon className="size-4 shrink-0 text-blue-500" />{t('hero.pills.' + id)}</span>)}
          </div>
          <div className="mt-5 flex flex-wrap items-start gap-x-3 gap-y-1 sm:mt-7 sm:gap-y-3">
            <InstallButton size="md" label={t('common.installFree')} className="w-full sm:w-auto" />
            <HashLink to="/#products" scroll={scrollWithOffset} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 py-2 text-sm font-semibold text-gray-700 hover:text-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-gray-200 dark:hover:text-blue-400">{t(handoff ? 'ecosystem.otherPlatforms' : 'ecosystem.allProducts')}<ArrowRight className="size-4" /></HashLink>
          </div>
          <div className="mt-2 flex flex-wrap gap-2 sm:mt-4" aria-label={t('ecosystem.availableHeading')}>
            {availableProducts.map(product => <HashLink key={product.id} to={product.id === 'lampa' ? '/lampa#lampa-install' : '/browser'} scroll={scrollWithOffset} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:border-blue-400 dark:border-gray-700 dark:text-gray-300"><span className="size-1.5 rounded-full bg-emerald-500" />{t(product.labelKey)}</HashLink>)}
          </div>
        </div>
        <EcosystemHeroVisual />
      </div>
    </section>
  )

  const handleScrollToFeatures = () => {
    scrollToElement(ecosystem ? 'products' : 'features')
  }

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden bg-white dark:bg-gray-950">
      {/* Background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(0,119,255,0.15),rgba(255,255,255,0))] dark:bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(0,119,255,0.3),rgba(0,0,0,0))]" />
        
        <motion.div
          animate={reduced ? undefined : {
            x: [0, 100, 0],
            y: [0, -50, 0],
          }}
          transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
          className="absolute top-1/4 -left-20 w-[600px] h-[600px] bg-gradient-to-r from-blue-400/30 to-purple-400/30 rounded-full blur-3xl"
        />
        <motion.div
          animate={reduced ? undefined : {
            x: [0, -100, 0],
            y: [0, 50, 0],
          }}
          transition={{ duration: 25, repeat: Infinity, ease: 'linear' }}
          className="absolute bottom-1/4 -right-20 w-[500px] h-[500px] bg-gradient-to-r from-cyan-400/30 to-blue-400/30 rounded-full blur-3xl"
        />
      </div>

      {/* Dot Pattern */}
      <div 
        className="absolute inset-0 opacity-[0.02] dark:opacity-[0.03]"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)`,
          backgroundSize: '40px 40px',
        }}
      />

      <div className="relative w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-20">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
          {/* Left Column - Content */}
          <div className="text-center lg:text-left">
            {ecosystem && (
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/5 px-4 py-2 text-sm font-semibold text-blue-600 dark:text-blue-400">
                <Sparkles className="size-4" />{t('ecosystem.tagline')}
              </div>
            )}
            {/* Main Heading */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className={`font-display font-black leading-[0.98] tracking-tight text-gray-900 dark:text-white ${ecosystem ? 'text-4xl sm:text-5xl lg:text-6xl xl:text-7xl' : 'text-5xl sm:text-6xl lg:text-7xl xl:text-8xl'}`}
            >
              {ecosystem ? t('ecosystem.hero') : t('hero.h.make')}{' '}
              {!ecosystem && <span className="font-serif font-bold italic">{t('hero.h.your')}</span>}{' '}
              {!ecosystem && t('hero.h.vk')}{' '}
              <span className="text-[#0077ff]">{ecosystem ? t('ecosystem.heroAccent') : t('hero.h.quiet')}</span>
            </motion.h1>

            {/* Description */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="mt-6 text-lg sm:text-xl text-gray-600 dark:text-gray-400 max-w-xl mx-auto lg:mx-0"
            >
              {ecosystem ? t('ecosystem.subtitle') : t('hero.subtitle', { features: config.stats.features })}
            </motion.p>

            {/* Feature Pills */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="mt-8 flex flex-wrap gap-2 justify-center lg:justify-start"
            >
              {features.map(({ Icon, id, color }) => (
                <motion.div
                  key={id}
                  whileHover={{ scale: 1.05 }}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white dark:bg-gray-800 shadow-sm border border-gray-200 dark:border-gray-700 cursor-default"
                >
                  <div className={`w-5 h-5 rounded-md bg-gradient-to-br ${color} flex items-center justify-center`}>
                    <Icon className="w-3 h-3 text-white" />
                  </div>
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{t(`hero.pills.${id}`)}</span>
                </motion.div>
              ))}
            </motion.div>

            {/* CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="mt-10 flex flex-col sm:flex-row items-center gap-4 justify-center lg:justify-start"
            >
              <InstallButton
                size="md"
                label={t('common.installFree')}
                className="w-full sm:w-auto"
              />

              <Button
                onClick={handleScrollToFeatures}
                variant="secondary"
                size="md"
                className="w-full sm:w-auto gap-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>{ecosystem ? t('ecosystem.allProducts') : t('common.allFeatures')}</span>
              </Button>
            </motion.div>

            {/* Social Proof - раскомментировать когда будет больше пользователей
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="mt-10 flex items-center gap-6 justify-center lg:justify-start"
            >
              <div className="flex items-center gap-1">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                ))}
                <span className="ml-2 text-sm font-medium text-gray-700 dark:text-gray-300">4.9</span>
              </div>
              <div className="h-4 w-px bg-gray-300 dark:bg-gray-600" />
              <div className="text-sm text-gray-500 dark:text-gray-400">
                <span className="font-semibold text-gray-700 dark:text-gray-300">10K+</span> пользователей
              </div>
            </motion.div>
            */}
          </div>

          {/* Right Column - Visual */}
          {ecosystem ? <EcosystemHeroVisual /> : <Hero3DCard />}
        </div>
      </div>

      {/* Bottom Gradient */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-white dark:from-gray-950 to-transparent pointer-events-none" />

      {/* Scroll Indicator */}
      <motion.button
        onClick={handleScrollToFeatures}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 hidden lg:flex flex-col items-center gap-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
      >
        <span className="text-xs font-medium">{t('common.learnMore')}</span>
        <motion.div
          animate={reduced ? undefined : { y: [0, 6, 0] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
        >
          <ArrowRight className="w-4 h-4 rotate-90" />
        </motion.div>
      </motion.button>
    </section>
  )
}
