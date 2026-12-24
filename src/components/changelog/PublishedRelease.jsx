import { Link } from 'react-router-dom'
import { Calendar, ChevronRight, ExternalLink, Github } from 'lucide-react'
import Badge from '../common/Badge'
import { useTranslation } from '../../i18n'

function LanguageNote({ release }) {
  const { t, lang } = useTranslation()
  if (release.noteLanguage === lang) return null
  return <p className="mb-3 text-xs leading-relaxed text-gray-500 dark:text-gray-400" data-release-language={release.noteLanguage}>{t('changelogPage.sourceLanguage.' + release.noteLanguage)}</p>
}

export function ReleaseSourceLink({ release }) {
  const { t } = useTranslation()
  return <a href={release.sourceUrl} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" className="site-focus inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold text-blue-700 hover:underline dark:text-blue-300"><Github className="size-4 shrink-0" aria-hidden="true" />{t('changelogPage.sourceRelease')}<ExternalLink className="size-3.5 shrink-0" aria-hidden="true" /></a>
}

export function PublishedReleaseNotes({ release, compact = false }) {
  const { t } = useTranslation()
  if (!release.sections.length) return <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-400">{t('changelogPage.readOriginal')}</p>
  return <div lang={release.noteLanguage === 'original' ? undefined : release.noteLanguage} className={compact ? 'space-y-4' : 'space-y-5'}>
    {release.sections.map((section, index) => <section key={index} data-source-section={section.type || 'original'} className={compact ? 'min-w-0' : 'min-w-0 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 sm:p-6'}>
      {section.title && (compact ? <h5 className="mb-2 break-words text-sm font-semibold text-gray-900 dark:text-white">{section.title}</h5> : <h2 className="mb-4 break-words text-xl font-bold text-gray-900 dark:text-white sm:text-2xl">{section.title}</h2>)}
      <div className="space-y-3">
        {section.items.map((item, i) => <div key={i} className={`flex min-w-0 gap-3 break-words text-gray-700 dark:text-gray-300 ${compact ? 'text-sm leading-relaxed' : 'rounded-xl bg-gray-50 p-4 leading-relaxed dark:bg-gray-800/50'}`}>
          {item.kind === 'bullet' && <span className="mt-2 size-1.5 shrink-0 rounded-full bg-blue-500" aria-hidden="true" />}<p className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]">{item.text}</p>
        </div>)}
      </div>
    </section>)}
  </div>
}

export function PublishedVersionCard({ release, isLatest, showChanges }) {
  const { t } = useTranslation()
  const date = new Date(release.date).toLocaleDateString(t('changelogPage.locale'), { day:'numeric', month:'long', year:'numeric', timeZone:'UTC' })
  return <article data-imported-release={release.version} className={`min-w-0 rounded-2xl border bg-white p-5 dark:bg-gray-900/60 sm:p-6 ${isLatest ? 'border-blue-500/30 dark:border-blue-500/30' : 'border-gray-200 dark:border-gray-800'}`}>
    <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
      <div><div className="mb-2 flex flex-wrap items-center gap-3"><h3 className="text-2xl font-bold text-gray-900 dark:text-white">v{release.version}</h3>{isLatest && <Badge variant="new">{t('changelogPage.latest')}</Badge>}</div><p className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400"><Calendar className="size-4" aria-hidden="true" /><time dateTime={release.date}>{date}</time></p></div>
      <Link to={`/browser/changelog/${release.version}`} className="site-focus inline-flex min-h-11 items-center gap-1 rounded-lg text-sm font-medium text-blue-700 hover:underline dark:text-blue-300">{t('changelogPage.more')}<ChevronRight className="size-4" aria-hidden="true" /></Link>
    </div>
    <h4 className="mb-3 break-words text-lg font-semibold text-gray-900 dark:text-white">{release.title}</h4>
    <LanguageNote release={release} />
    {showChanges ? <PublishedReleaseNotes release={release} compact /> : release.highlights.length ? <div className="space-y-2">
      {release.highlights.map((text, i) => <div key={i} className="flex min-w-0 items-start gap-2.5 rounded-xl bg-gray-50 px-3.5 py-2.5 text-sm leading-snug text-gray-700 dark:bg-gray-800/60 dark:text-gray-300"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-blue-500" aria-hidden="true" /><span className="min-w-0 line-clamp-3 [overflow-wrap:anywhere]" lang={release.noteLanguage === 'original' ? undefined : release.noteLanguage}>{text}</span></div>)}
    </div> : <p className="text-sm text-gray-600 dark:text-gray-400">{t('changelogPage.readOriginal')}</p>}
    <div className="mt-4 border-t border-gray-100 pt-2 dark:border-gray-800"><ReleaseSourceLink release={release} /></div>
  </article>
}

export function PublishedLanguageNote({ release }) { return <LanguageNote release={release} /> }
