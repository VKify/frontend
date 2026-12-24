import { useState, useRef, useCallback } from 'react'
import FloatingMenu from './FloatingMenu'
import { primaryActionSurface, actionSizeClasses } from './Button'
import { Link } from 'react-router-dom'
import { ChevronDown, ExternalLink, Check, Copy, Layers } from 'lucide-react'
import { HashLink } from 'react-router-hash-link'
import { scrollWithOffset } from '../../utils/scroll'
import { useTranslation } from '../../i18n'
import { useInstall, INSTALL_OPTIONS, DESKTOP_INSTALL_URL } from '../../hooks/useInstall'
import BrowserLogo from './BrowserLogo'
import { browserIcons } from './BrowserIcons'

// Размеры зеркалят Button, чтобы сплит-кнопка совпадала с обычными по высоте.
const sizes = { sm: actionSizeClasses.sm + ' gap-1.5', md: actionSizeClasses.md + ' gap-2', lg: actionSizeClasses.lg + ' gap-2' }
const caretSizes = { sm: 'px-2', md: 'px-2.5', lg: 'px-3' }
const logoSizes = { sm: 'w-4 h-4', md: 'w-5 h-5', lg: 'w-5 h-5' }


// Сплит-кнопка установки: основное действие ведёт в магазин ТЕКУЩЕГО
// браузера пользователя (Firefox → инструкция на сайте, остальные → Chrome
// Web Store), а стрелка открывает меню со всеми вариантами установки.
//
// Меню рендерится через портал в <body> с position:fixed — иначе секции
// с overflow:hidden (Hero, HowItWorks) обрезают выпадающий список.
export default function InstallButton({
  size = 'md',
  className = '',
  label,
  block = false,
  dropUp = false,
  single = false,
}) {
  const { t } = useTranslation()
  const { browser, href, logo, internal, handoff } = useInstall()
  const [copyState, setCopyState] = useState('idle')
  const copyDesktopLink = async () => {
    try {
      await navigator.clipboard.writeText(DESKTOP_INSTALL_URL)
      setCopyState('copied')
    } catch { setCopyState('manual') }
  }
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const closeMenu = useCallback(() => setOpen(false), [])
  const MainLogo = browserIcons[logo] || browserIcons.chrome
  const mainLabel = handoff ? t('install.copyForDesktop') : label || t('common.install')
  const focus = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white'

  const menu = (
    <FloatingMenu open={open} onClose={closeMenu} anchorRef={ref} block={block} dropUp={dropUp} label={t('install.chooseBrowser')}>
      <div className="space-y-1">
        {handoff && (
          <HashLink to="/#products" role="menuitem" scroll={scrollWithOffset} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-gray-900 hover:bg-gray-100 dark:text-white dark:hover:bg-gray-800">
            <Layers className="size-5 text-blue-500" />{t('ecosystem.otherPlatforms')}
          </HashLink>
        )}
        {INSTALL_OPTIONS.map((opt) => {
          const isCurrent = !handoff && browser === opt.id
          return opt.internal ? (
            <Link
              key={opt.id}
              to={opt.href}
              role="menuitem"
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors ${
                isCurrent ? 'bg-blue-50 dark:bg-blue-900/20' : 'hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              <BrowserLogo name={opt.id} className="w-6 h-6 flex-shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-semibold text-gray-900 dark:text-white">
                    {t(`install.for.${opt.id}`)}
                  </span>
                  {isCurrent && <Check className="w-3.5 h-3.5 text-[#0077ff] flex-shrink-0" />}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">{opt.store}</div>
              </div>
              <ExternalLink className="w-4 h-4 text-gray-400 flex-shrink-0" />
            </Link>
          ) : (
            <a
              key={opt.id}
              href={opt.href}
              target="_blank"
              rel="noopener noreferrer"
              role="menuitem"
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors ${
                isCurrent ? 'bg-blue-50 dark:bg-blue-900/20' : 'hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              <BrowserLogo name={opt.id} className="w-6 h-6 flex-shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-semibold text-gray-900 dark:text-white">
                    {t(`install.for.${opt.id}`)}
                  </span>
                  {isCurrent && <Check className="w-3.5 h-3.5 text-[#0077ff] flex-shrink-0" />}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">{opt.store}</div>
              </div>
              <ExternalLink className="w-4 h-4 text-gray-400 flex-shrink-0" />
            </a>
          )
        })}
      </div>
      <p className="px-3 pt-2 pb-1 mt-2 text-[11px] leading-snug text-gray-400 dark:text-gray-500 border-t border-gray-100 dark:border-gray-800">
        {t(handoff ? 'install.compatibleHint' : 'install.chromiumHint')}
      </p>
    </FloatingMenu>
  )

  return (
    <div className={`min-w-0 ${block ? 'w-full' : ''} ${className}`}>
      <div ref={ref} className="relative flex w-full rounded-xl shadow-lg shadow-blue-500/25 overflow-hidden">
        {handoff ? (
          <button type="button" onClick={copyDesktopLink} className={`min-w-0 flex-auto inline-flex items-center justify-center text-center font-semibold ${primaryActionSurface} transition-colors ${focus} ${sizes[size]}`}>
            {copyState === 'copied' ? <Check className="size-5 shrink-0" /> : <Copy className="size-5 shrink-0" />}
            <span>{copyState === 'copied' ? t('detail.copied') : mainLabel}</span>
          </button>
        ) : internal ? <Link to={href}
          className={`min-w-0 flex-auto inline-flex items-center justify-center text-center font-semibold ${primaryActionSurface} transition-colors ${focus} ${sizes[size]}`}>
          <MainLogo className={`${logoSizes[size]} shrink-0`} />
          <span>{mainLabel}</span>
        </Link> : <a href={href} target="_blank" rel="noopener noreferrer"
          className={`min-w-0 flex-auto inline-flex items-center justify-center text-center font-semibold ${primaryActionSurface} transition-colors ${focus} ${sizes[size]}`}>
          <MainLogo className={`${logoSizes[size]} shrink-0`} />
          <span>{mainLabel}</span>
        </a>}
        {!single && <button type="button" onClick={() => setOpen(o => !o)}
          aria-label={t('install.chooseBrowser')} aria-expanded={open} aria-haspopup="menu"
          className={`flex-none flex min-w-11 items-center justify-center ${primaryActionSurface} border-l border-white/25 transition-colors ${focus} ${caretSizes[size]}`}>
          <ChevronDown className={`w-4 h-4 motion-safe:transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
        </button>}
      </div>
      {handoff && <div role="status" className="empty:mt-0 mt-2 text-center text-xs text-gray-600 dark:text-gray-300">
        {copyState === 'copied' && t('install.desktopCopied')}
        {copyState === 'manual' && <><p>{t('install.desktopManual')}</p><input aria-label={t('install.desktopUrl')} readOnly value={DESKTOP_INSTALL_URL} onFocus={e => e.currentTarget.select()} className="mt-1 w-full rounded-md border border-gray-300 bg-white p-2 text-gray-900 dark:border-gray-600 dark:bg-gray-900 dark:text-white" /></>}
      </div>}
      {!single && menu}
    </div>
  )
}
