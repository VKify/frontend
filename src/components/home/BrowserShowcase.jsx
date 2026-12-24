import { useState } from 'react'
import { ArrowUpRight, Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import VkMockup from '../common/VkMockup'
import { useTranslation } from '../../i18n'
import { themes } from '../../data/themes'
import { isDarkColor } from '../../utils/colors'

// The first palette is a branded demo; the other three are actual catalogue presets.
const palettes = [
  { name: 'VKify', bg: '#0b1220', card: '#152238', accent: '#0077ff' },
  ...['rose-pine', 'nord', 'dracula'].map(id => {
    const theme = themes.find(item => item.id === id)
    return { id: theme.id, name: theme.name, ...theme.preview }
  }),
]
const demoSettings = { block_depth: true }
let lastSelected = 0

export default function BrowserShowcase() {
  const { t, lang } = useTranslation()
  const [selected, setSelected] = useState(lastSelected)
  const palette = palettes[selected]
  const select = index => { lastSelected = index; setSelected(index) }

  return (
    <div className="relative mx-auto w-full max-w-2xl min-w-0">
      <div aria-hidden="true" className="pointer-events-none absolute -inset-3 sm:-inset-6 rounded-full bg-gradient-to-br from-blue-500/20 via-indigo-500/20 to-cyan-400/20 blur-3xl" />
      <div className="relative overflow-hidden rounded-3xl border border-white/60 bg-white/80 p-2 shadow-2xl shadow-blue-900/15 backdrop-blur-xl dark:border-gray-700/70 dark:bg-gray-800/70 sm:p-3">
        <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-gray-50 dark:border-gray-700 dark:bg-gray-900">
          <div className="flex items-center gap-3 border-b border-gray-200 px-4 py-3 dark:border-gray-700">
            <div aria-hidden="true" className="flex gap-1.5"><span className="size-2.5 rounded-full bg-red-400" /><span className="size-2.5 rounded-full bg-amber-400" /><span className="size-2.5 rounded-full bg-emerald-400" /></div>
            <span className="flex-1 rounded-lg bg-white py-1 text-center text-xs text-gray-600 dark:bg-gray-950 dark:text-gray-400">vk.com</span>
            <span className="sr-only">{t('ecosystem.previewLabel')}</span>
          </div>
          {/* Do not remount the measured VK canvas when changing colours. */}
          <div data-theme-preview={palette.name} className="pointer-events-none aspect-[16/10] overflow-hidden" aria-hidden="true">
            <VkMockup bg={palette.bg} accent={palette.accent} card={palette.card} previewWidth={940}
              settings={demoSettings} demoProfile={{ lang, subtitle: t('ecosystem.previewLabel') }} />
          </div>
        </div>
        <div className="flex flex-col gap-1 px-2 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-4 sm:py-4">
          <fieldset className="flex min-w-0 shrink-0 items-center justify-center gap-1 sm:justify-start">
            <legend className="sr-only">{t('ecosystem.tryTheme')}</legend>
            {palettes.map((theme, index) => (
              <button key={theme.name} type="button" aria-label={theme.name} title={theme.name} aria-pressed={selected === index} onClick={() => select(index)}
                className={'grid size-11 shrink-0 place-items-center rounded-xl border-2 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-cyan-300 ' + (selected === index ? 'border-blue-600 bg-white/90 shadow-sm dark:border-blue-400 dark:bg-gray-950' : 'border-transparent hover:bg-blue-500/10')}>
                <span className="relative grid size-8 overflow-hidden rounded-full border border-gray-400/70 shadow-sm" style={{ background: 'linear-gradient(135deg, ' + theme.bg + ' 48%, ' + theme.accent + ' 48%)' }}>
                  {selected === index && <span className="absolute bottom-0.5 right-0.5 grid size-[19px] place-items-center rounded-full" style={{ backgroundColor: theme.accent, color: isDarkColor(theme.accent) ? '#fff' : '#030712' }}><Check className="size-3.5" strokeWidth={3} /></span>}
                </span>
              </button>
            ))}
          </fieldset>
          <div className="flex min-w-0 flex-1 items-center justify-between gap-3 sm:gap-2">
            <div aria-live="polite" className="min-w-0 text-sm font-semibold text-gray-700 dark:text-gray-200">
              {palette.id ? <Link to={'/themes/' + palette.id} aria-label={t('ecosystem.openPreviewTheme', { name: palette.name })} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg text-blue-700 hover:underline focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-blue-300">{palette.name}<ArrowUpRight className="size-3.5 shrink-0" /></Link> : <span className="inline-flex min-h-11 items-center">{palette.name}</span>}
            </div>
            <Link to="/themes" className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg text-sm font-semibold text-blue-700 hover:underline focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-blue-300">{t('ecosystem.browseThemes')}<ArrowUpRight className="size-4" /></Link>
          </div>
        </div>
      </div>
    </div>
  )
}
