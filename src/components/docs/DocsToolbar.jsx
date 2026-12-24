import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from '../../i18n'
import PlatformNav from './PlatformNav'
import DocsSearch from './DocsSearch'

export default function DocsToolbar({ active, back = '/docs', label }) {
  const { lang } = useTranslation()
  return <div data-docs-toolbar>
    <div className="mb-4 flex min-w-0 items-center justify-between gap-3">
      <Link to={back} className="inline-flex min-w-0 min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-blue-600 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-blue-500 dark:text-blue-400 dark:hover:text-blue-300">
        <ArrowLeft className="size-4 shrink-0" aria-hidden="true" /><span>{label || (lang === 'ru' ? 'Все платформы' : 'All platforms')}</span>
      </Link>
      <DocsSearch />
    </div>
    <PlatformNav active={active} />
  </div>
}
