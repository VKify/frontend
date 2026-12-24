import { useLayoutEffect, useRef } from 'react'
import { X, Heart, ExternalLink, Shield, CreditCard, Wallet } from 'lucide-react'
import { useTranslation } from '../../i18n'

// Keep the existing payment destinations. No payment is started until a
// visitor explicitly follows one of the external links.
const donateOptions = [
  { id: 'vkDonut', title: 'VK Donut', href: 'https://vk.ru/vkify?analytics_screen=profile&levelId=3650&source=donut_banner&w=donut_payment822543105', icon: Heart, color: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300' },
  { id: 'cloudtips', title: 'CloudTips', href: 'https://pay.cloudtips.ru/p/b59e1765', icon: CreditCard, color: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300' },
  { id: 'tribute', title: 'Tribute', href: 'https://t.me/tribute/app?startapp=dE4k', icon: Wallet, color: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300' },
]

export default function DonateModal({ isOpen, onClose, id = 'donate-dialog' }) {
  const { t } = useTranslation()
  const dialog = useRef(null)
  const closeButton = useRef(null)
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

  return <dialog ref={dialog} id={id} data-donate-dialog aria-labelledby={`${id}-title`} aria-describedby={`${id}-subtitle`}
    onCancel={event => {event.preventDefault();onClose()}}
    onClick={event => {if(event.target === event.currentTarget) onClose()}}
    className="site-donate-dialog rounded-2xl border border-gray-200 bg-white text-gray-900 shadow-xl dark:border-gray-700 dark:bg-gray-900 dark:text-white">
    {isOpen && <div className="p-3 sm:p-5">
      <header className="border-b border-gray-200 pb-3 dark:border-gray-800 sm:pb-4">
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300"><Heart className="size-5" aria-hidden="true" /></span>
          <h2 id={`${id}-title`} className="min-w-0 flex-1 text-lg font-bold leading-tight sm:text-xl">{t('donate.title')}</h2>
          <button type="button" ref={closeButton} onClick={onClose} aria-label={t('donate.close')} className="site-focus site-icon-control size-11 rounded-xl text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"><X className="size-5" aria-hidden="true" /></button>
        </div>
        <p id={`${id}-subtitle`} className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-400">{t('donate.subtitle')}</p>
      </header>
      <div className="space-y-2 py-3 sm:py-4">
        {donateOptions.map(option => <a key={option.id} data-donate-option={option.id} href={option.href} target="_blank" rel="noopener noreferrer"
          className="site-focus grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-xl border border-gray-200 px-2.5 py-3 transition-colors hover:border-blue-300 hover:bg-gray-50 dark:border-gray-800 dark:hover:border-blue-800 dark:hover:bg-gray-800/60 sm:gap-3 sm:px-3">
          <span className={`grid size-9 shrink-0 place-items-center rounded-lg sm:size-10 ${option.color}`}><option.icon className="size-5" aria-hidden="true" /></span>
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5"><span className="font-semibold leading-tight">{option.title}</span><span className="text-xs font-medium text-gray-600 dark:text-gray-400">{t(`donate.${option.id}.badge`)}</span></span>
            <span className="mt-1 block text-sm leading-5 text-gray-600 dark:text-gray-400">{t(`donate.${option.id}.description`)}</span>
          </span>
          <ExternalLink className="size-3.5 shrink-0 text-gray-500 dark:text-gray-400" aria-hidden="true" />
        </a>)}
      </div>
      <p className="flex items-center gap-2 px-1 text-xs leading-relaxed text-gray-600 dark:text-gray-400"><Shield className="size-4 shrink-0" aria-hidden="true" />{t('donate.secure')}</p>
    </div>}
  </dialog>
}
