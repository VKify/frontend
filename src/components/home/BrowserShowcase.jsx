import { useState } from 'react'
import { ArrowUpRight, Check } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import VkMockup from '../common/VkMockup'
import { useTranslation } from '../../i18n'

const palettes = [
  { name: 'VKify', bg: '#0b1220', card: '#152238', accent: '#0077ff' },
  { name: 'Rose Pine', bg: '#191724', card: '#26233a', accent: '#ebbcba' },
  { name: 'Nord', bg: '#2e3440', card: '#3b4252', accent: '#88c0d0' },
  { name: 'Dracula', bg: '#282a36', card: '#343746', accent: '#bd93f9' },
]

export default function BrowserShowcase() {
  const { t } = useTranslation()
  const reduced = useReducedMotion()
  const [selected, setSelected] = useState(0)
  const palette = palettes[selected]
  return (
    <div className="relative min-w-0">
      <div aria-hidden="true" className="pointer-events-none absolute -inset-6 rounded-full bg-gradient-to-br from-blue-500/20 via-indigo-500/20 to-cyan-400/20 blur-3xl" />
      <div className="relative overflow-hidden rounded-3xl border border-white/60 bg-white/80 p-2 shadow-2xl shadow-blue-900/15 backdrop-blur-xl dark:border-gray-700/70 dark:bg-gray-800/70 sm:p-3">
        <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-gray-50 dark:border-gray-700 dark:bg-gray-900">
          <div className="flex items-center gap-3 border-b border-gray-200 px-4 py-3 dark:border-gray-700">
            <div aria-hidden="true" className="flex gap-1.5"><span className="size-2.5 rounded-full bg-red-400" /><span className="size-2.5 rounded-full bg-amber-400" /><span className="size-2.5 rounded-full bg-emerald-400" /></div>
            <span className="flex-1 rounded-lg bg-white py-1 text-center text-xs text-gray-600 dark:bg-gray-950 dark:text-gray-400">vk.com</span>
            <span className="sr-only">{t('ecosystem.previewLabel')}</span>
          </div>
          <div data-theme-preview={palette.name} className="pointer-events-none aspect-[16/10] overflow-hidden" aria-hidden="true">
            <motion.div key={selected} animate={{ opacity: 1 }} initial={reduced ? false : { opacity: 0.75 }} transition={{ duration: 0.16 }} className="w-full">
              <VkMockup {...palette} previewWidth={1000} />
            </motion.div>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 px-2 py-3 sm:px-4 sm:py-4">
          <fieldset className="flex min-w-0 items-center gap-1.5">
            <legend className="sr-only">{t('ecosystem.tryTheme')}</legend>
            {palettes.map((theme, index) => (
              <button key={theme.name} type="button" aria-label={theme.name} title={theme.name} aria-pressed={selected === index} onClick={() => setSelected(index)}
                className={'grid size-11 shrink-0 place-items-center rounded-xl border-2 transition-colors focus-visible:ring-2 focus-visible:ring-blue-500 ' + (selected === index ? 'border-blue-500 bg-white/90 shadow-sm dark:bg-gray-950' : 'border-transparent hover:bg-blue-500/10')}>
                <span className="grid size-7 place-items-center rounded-full" style={{ backgroundColor: theme.accent }}>
                  {selected === index && <Check className={'size-4 ' + (index === 0 ? 'text-white' : 'text-gray-950')} strokeWidth={3} />}
                </span>
              </button>
            ))}
          </fieldset>
          <span className="text-sm font-semibold text-gray-700 dark:text-gray-200" aria-live="polite">{palette.name}</span>
          <Link to="/themes" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg text-sm font-semibold text-blue-600 hover:underline focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-blue-400">{t('ecosystem.browseThemes')}<ArrowUpRight className="size-4" /></Link>
        </div>
      </div>
    </div>
  )
}
