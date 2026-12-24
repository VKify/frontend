import { motion, useReducedMotion } from 'framer-motion'
import { useState, useEffect } from 'react'
import { Home } from 'lucide-react'
import SEO from '../components/common/SEO'
import Button from '../components/common/Button'
import Logo from '../components/common/Logo'
import { useTranslation } from '../i18n'

// The original ambient particles, timings and background layers are unchanged.
function FloatingParticles() {
  const [windowSize, setWindowSize] = useState({ width: 1000, height: 800 })

  useEffect(() => {
    setWindowSize({ width: window.innerWidth, height: window.innerHeight })
  }, [])

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {[...Array(15)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-2 h-2 rounded-full bg-[#0077ff]/20"
          initial={{
            x: Math.random() * windowSize.width,
            y: Math.random() * windowSize.height,
          }}
          animate={{
            x: Math.random() * windowSize.width,
            y: Math.random() * windowSize.height,
            scale: [1, 1.5, 1],
            opacity: [0.3, 0.6, 0.3],
          }}
          transition={{
            duration: 10 + Math.random() * 20,
            repeat: Infinity,
            repeatType: 'reverse',
            ease: 'linear',
          }}
        />
      ))}
    </div>
  )
}

export default function NotFound() {
  const { t } = useTranslation()
  const reduced = useReducedMotion()
  const [clickCount, setClickCount] = useState(0)
  const [showEasterEgg, setShowEasterEgg] = useState(false)

  useEffect(() => {
    if (clickCount >= 5) { setShowEasterEgg(true); setClickCount(0) }
  }, [clickCount])
  useEffect(() => {
    if (!showEasterEgg) return
    const timer = setTimeout(() => setShowEasterEgg(false), 3000)
    return () => clearTimeout(timer)
  }, [showEasterEgg])
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-gray-50 via-white to-gray-50 dark:from-gray-900 dark:via-gray-950 dark:to-gray-900 pt-20 pb-16 relative overflow-hidden">
      <SEO title={t('notFound.seoTitle')} description={t('notFound.seoDescription')} robots="noindex, follow" />
      {/* Floating Particles */}
      <FloatingParticles />

      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 -left-32 w-96 h-96 bg-[#0077ff]/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-cyan-500/5 rounded-full blur-3xl" />
      </div>

      {showEasterEgg && (reduced ? (
        <div data-not-found-egg role="status" className="fixed inset-x-0 bottom-6 z-50 mx-auto w-fit max-w-[calc(100%-32px)] rounded-xl border border-blue-200 bg-white px-4 py-3 text-sm font-semibold text-blue-700 shadow-lg dark:border-blue-900 dark:bg-gray-900 dark:text-blue-300">
          {t('notFound.easterEgg')}
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          data-not-found-egg role="status" aria-label={t('notFound.easterEgg')} className="fixed inset-0 flex items-center justify-center z-50 pointer-events-none"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: [0, 1.2, 1] }}
            className="text-6xl"
          >
            🎉
          </motion.div>
          {[...Array(20)].map((_, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 1, scale: 0 }}
              animate={{
                opacity: 0,
                scale: 1,
                x: (Math.random() - 0.5) * 500,
                y: (Math.random() - 0.5) * 500,
              }}
              transition={{ duration: 1, delay: i * 0.05 }}
              data-not-found-confetti className="absolute text-2xl"
            >
              {['🎊', '✨', '🌟', '💫', '🎈'][Math.floor(Math.random() * 5)]}
            </motion.div>
          ))}
        </motion.div>
      ))}

      <div data-not-found-content className="relative z-10 mx-auto w-full max-w-3xl px-4 text-center sm:px-6 lg:px-8">
        <div className="relative mx-auto w-full max-w-[600px]">
          {/* Keep the existing breathing glow behind the error code. */}
          <motion.div
              animate={{
                scale: [1, 1.1, 1],
                opacity: [0.3, 0.5, 0.3],
              }}
              transition={{ duration: 4, repeat: Infinity }}
              className="absolute inset-0 bg-gradient-to-r from-[#0077ff]/20 via-purple-500/20 to-cyan-500/20 blur-3xl rounded-full scale-150"
            />
          <button type="button" data-not-found-code aria-label={t('notFound.errorCode')} onClick={() => setClickCount(count => count + 1)}
            className="site-focus relative block w-full rounded-3xl text-[#0069df] transition-colors hover:text-[#0058bf] dark:text-[#66a8ff] dark:hover:text-[#8dc2ff]">
            {/* A deliberately broken zero: a minimal, flat VKify error mark. */}
            <svg viewBox="0 0 620 220" className="block h-auto w-full" fill="currentColor" aria-hidden="true">
              <path fillRule="evenodd" d="M118 12H164V129H201V168H164V208H118V168H20V134L118 12ZM118 71 62 129H118Z" />
              <path d="M364.45 50.6A77 84 0 1 1 329.9 28.86" fill="none" stroke="currentColor" strokeWidth="40" strokeLinecap="butt" />
              <path fillRule="evenodd" transform="translate(399 0)" d="M118 12H164V129H201V168H164V208H118V168H20V134L118 12ZM118 71 62 129H118Z" />
            </svg>
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center"><Logo className="h-auto w-[10%]" /></span>
          </button>
        </div>
        <h1 className="mt-8 font-display text-[clamp(1.75rem,4vw,2.75rem)] font-bold leading-tight tracking-tight text-gray-950 dark:text-white sm:mt-10">
          {t('notFound.title')}
        </h1>
        <Button to="/" data-not-found-home className="mt-6 gap-2 sm:mt-7">
          <Home className="size-4 shrink-0" aria-hidden="true" />{t('notFound.home')}
        </Button>
      </div>
    </div>
  )
}
