import { useState } from 'react'
import { ArrowUpRight, Palette } from 'lucide-react'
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
    <div className="min-w-0 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl shadow-blue-950/10 dark:border-gray-700 dark:bg-gray-900 sm:rounded-3xl">
      <div className="flex items-center gap-3 border-b border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-800 sm:px-4">
        <div aria-hidden="true" className="flex gap-1"><span className="size-2 rounded-full bg-red-400" /><span className="size-2 rounded-full bg-amber-400" /><span className="size-2 rounded-full bg-emerald-400" /></div>
        <span className="flex-1 rounded-md bg-white py-1 text-center text-xs text-gray-600 dark:bg-gray-950 dark:text-gray-400">vk.com · {t('ecosystem.previewLabel')}</span>
        <Link to="/browser" aria-label={t('ecosystem.browserDetails')} className="grid size-8 shrink-0 place-items-center rounded-lg text-blue-600 hover:bg-blue-500/10 dark:text-blue-400"><ArrowUpRight className="size-4" /></Link>
      </div>
      <div data-theme-preview={palette.name} className="pointer-events-none h-[174px] overflow-hidden sm:h-[238px] lg:h-[322px]" aria-hidden="true">
        <motion.div key={selected} animate={{ opacity: 1 }} initial={reduced ? false : { opacity: 0.75 }} transition={{ duration: 0.16 }} className="w-full">
          <VkMockup {...palette} previewWidth={1120} />
        </motion.div>
      </div>
      <fieldset className="border-t border-gray-200 p-3 dark:border-gray-700 sm:p-4">
        <legend className="sr-only">{t('ecosystem.tryTheme')}</legend>
        <div className="mb-2 flex items-center justify-between gap-2 text-xs font-medium text-gray-600 dark:text-gray-400">
          <span className="flex items-center gap-1.5"><Palette className="size-4 text-blue-500" />{t('ecosystem.tryTheme')}</span>
          <Link to="/themes" className="font-semibold text-blue-600 hover:underline dark:text-blue-400">{t('ecosystem.browseThemes')}</Link>
        </div>
        <div className="grid grid-cols-4 gap-1">
          {palettes.map((theme, index) => (
            <button key={theme.name} type="button" aria-pressed={selected === index} onClick={() => setSelected(index)}
              className={'flex min-h-10 items-center justify-center gap-1 rounded-xl border px-1 text-[11px] font-semibold sm:gap-2 sm:px-2 sm:text-xs transition-colors focus-visible:ring-2 focus-visible:ring-blue-500 ' + (selected === index ? 'border-blue-500 bg-blue-500/10 text-blue-700 dark:text-blue-300' : 'border-gray-200 text-gray-600 hover:border-blue-400 dark:border-gray-700 dark:text-gray-300')}>
                <span className="size-2.5 shrink-0 rounded-full sm:size-3" style={{ backgroundColor: theme.accent }} />{theme.name}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  )
}
