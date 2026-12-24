import { Sparkles } from 'lucide-react'
import { useTranslation } from '../../i18n'
export default function Loading() {
  const { lang } = useTranslation()
  return <div className="flex min-h-[65vh] items-center justify-center" role="status" aria-live="polite">
    <div className="flex items-center gap-3 rounded-xl text-sm font-medium text-gray-500 dark:text-gray-400">
      <Sparkles className="size-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
      {lang === 'ru' ? 'Загрузка…' : 'Loading…'}
    </div>
  </div>
}
