import { Check, Zap } from 'lucide-react'
import { useTranslation } from '../../i18n'

// Only one action is visible at a time: above the preview on small screens,
// in the existing sticky controls on desktop. Nothing is fixed over content.
export default function ThemeApplyAction({ variant, onApply, detected, applying, applied, applyError }) {
    const { t } = useTranslation()
    const mobile = variant === 'mobile'
    return (
        <div className={mobile ? 'lg:hidden px-4 sm:px-6 py-3 bg-white dark:bg-gray-950' : 'hidden lg:block space-y-3'}>
            <div className={mobile ? 'mx-auto max-w-5xl space-y-2' : 'space-y-3'}>
                <button
                    type="button"
                    data-theme-apply={variant}
                    onClick={onApply}
                    disabled={detected === null || applying}
                    aria-busy={detected === null || applying}
                    className="flex items-center justify-center gap-2 w-full min-h-11 py-3 px-4 bg-[#0077ff] hover:bg-blue-500 text-white text-sm font-bold rounded-xl active:scale-[0.98] transition-colors disabled:opacity-60 disabled:cursor-wait focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 motion-reduce:transform-none"
                >
                    {detected === null ? t('install.detecting') : applying ? t('install.applying') : applied
                        ? <><Check className="w-4 h-4" /> {t('detail.applied')}</>
                        : <><Zap className="w-4 h-4" /> {t('detail.apply')}</>}
                </button>
                {applyError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{t('themePreview.applyFailed')}</p>}
            </div>
        </div>
    )
}
