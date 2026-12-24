import { useEffect, useId, useRef } from 'react'
import { Link } from 'react-router-dom'
import { HashLink } from 'react-router-hash-link'
import { X, Sparkles } from 'lucide-react'
import InstallButton from '../../components/common/InstallButton'
import { INSTALL_OPTIONS, useInstall } from '../../hooks/useInstall'
import { useTranslation } from '../../i18n'
import { scrollWithOffset } from '../../utils/scroll'

export default function InstallModal({ onClose, kind = 'theme' }) {
    const { t } = useTranslation()
    const { handoff } = useInstall()
    const dialog = useRef(null)
    const closeButton = useRef(null)
    const title = useId()
    const description = useId()

    useEffect(() => {
        const node = dialog.current
        const trigger = document.activeElement
        const previousOverflow = document.body.style.overflow
        node.showModal()
        document.body.style.overflow = 'hidden'
        closeButton.current?.focus()
        return () => {
            if (node.open) node.close()
            document.body.style.overflow = previousOverflow
            if (trigger?.isConnected) trigger.focus({ preventScroll: true })
        }
    }, [])

    return (
        <dialog ref={dialog} aria-labelledby={title} aria-describedby={description}
            onCancel={e => { e.preventDefault(); onClose() }}
            onClick={e => { if (e.target === e.currentTarget) onClose() }}
            className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-auto rounded-3xl border border-gray-200 bg-white p-0 text-gray-900 shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white">
            <div className="relative p-6 sm:p-8">
                <button ref={closeButton} type="button" aria-label={t('install.closeDialog')} onClick={onClose}
                    className="absolute right-4 top-4 grid size-11 place-items-center rounded-xl text-gray-600 hover:bg-gray-100 focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-gray-300 dark:hover:bg-gray-800">
                    <X className="size-5" />
                </button>
                <span className="mb-5 grid size-12 place-items-center rounded-2xl bg-blue-500/10 text-[#0077ff]"><Sparkles className="size-6" /></span>
                <h2 id={title} className="font-display text-2xl font-bold">{t('install.title')}</h2>
                <p id={description} className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-300">{t(handoff ? 'install.desktopHint' : kind === 'wallpaper' ? 'install.wallpaperSubtitle' : 'install.subtitle')}</p>
                <div className="mt-6 space-y-3">
                    <InstallButton block single label={t('common.installFree')} />
                    {handoff && <HashLink to="/#products" scroll={scrollWithOffset} onClick={onClose} className="block rounded-xl px-4 py-3 text-center text-sm font-semibold text-blue-600 hover:bg-blue-500/10 dark:text-blue-400">{t('ecosystem.otherPlatforms')}</HashLink>}
                    <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 py-1 text-xs text-gray-600 dark:text-gray-400">
                        {INSTALL_OPTIONS.map(opt => opt.internal
                            ? <Link key={opt.id} to={opt.href} className="underline underline-offset-4" onClick={onClose}>{t('install.for.' + opt.id)}</Link>
                            : <a key={opt.id} href={opt.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{t('install.for.' + opt.id)}</a>)}
                    </div>
                    <button type="button" onClick={onClose} className="w-full rounded-xl border border-gray-200 py-3 text-sm font-semibold hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-gray-700 dark:hover:bg-gray-800">{t('install.continuePreview')}</button>
                </div>
            </div>
        </dialog>
    )
}
