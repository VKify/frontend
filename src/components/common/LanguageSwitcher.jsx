import { useState, useRef, useCallback, useId } from 'react'
import { Globe, Check, ChevronDown } from 'lucide-react'
import { useTranslation, LANG_NAMES } from '../../i18n'
import FloatingMenu from './FloatingMenu'

export default function LanguageSwitcher({ className = '' }) {
  const { lang, setLang, supported, t } = useTranslation()
  const [open, setOpen] = useState(false)
  const ref = useRef(null), trigger = useRef(null)
  const id = useId()
  const close = useCallback(() => setOpen(false), [])
  return (
    <div ref={ref} className={'relative ' + className}>
      <button ref={trigger} type="button" onClick={() => setOpen(o => !o)}
        aria-haspopup="menu" aria-expanded={open} aria-controls={id} aria-label={t('header.language') + ': ' + LANG_NAMES[lang]}
        className="site-focus site-header-control flex items-center gap-1.5 px-2.5 rounded-lg bg-tertiary hover:bg-primary/10 text-sm font-medium text-gray-700 dark:text-gray-200 transition-colors">
        <Globe className="size-4" aria-hidden="true" />
        <span className="uppercase">{lang}</span>
        <ChevronDown className={'size-3.5 motion-safe:transition-transform duration-150 ' + (open ? 'rotate-180' : '')} aria-hidden="true" />
      </button>
      <FloatingMenu open={open} onClose={close} anchorRef={ref} id={id} label={t('header.language')} narrow>
        {supported.map(code => <button key={code} type="button" role="menuitemradio" aria-checked={code === lang}
          onClick={() => {setLang(code); close(); trigger.current?.focus({preventScroll:true})}}
          className={'site-focus flex w-full min-h-11 xl:min-h-9 items-center justify-between gap-3 rounded-lg px-3 text-sm transition-colors ' + (code === lang ? 'bg-blue-500/10 text-blue-700 dark:text-blue-300 font-semibold' : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800')}>
          <span className="flex items-center gap-2"><span className="w-5 font-mono text-xs uppercase text-gray-500 dark:text-gray-400">{code}</span>{LANG_NAMES[code]}</span>
          {code === lang && <Check className="size-4 shrink-0" aria-hidden="true" />}
        </button>)}
      </FloatingMenu>
    </div>
  )
}
