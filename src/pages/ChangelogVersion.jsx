import { useParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, Calendar, Sparkles, Bug, Zap, AlertTriangle } from 'lucide-react'
import SEO from '../components/common/SEO'
import Button from '../components/common/Button'
import Badge from '../components/common/Badge'
import { getVersionBySlug, localizeRelease } from '../data/changelog'
import { useTranslation } from '../i18n'
import { usePublishedReleases } from '../hooks/usePublishedReleases'
import { localizePublished, stableVersion, RELEASES_WEB } from '../services/publishedReleases'
import { PublishedReleaseNotes, PublishedLanguageNote, ReleaseSourceLink } from '../components/changelog/PublishedRelease'

export default function ChangelogVersion() {
  const { t, lang } = useTranslation()
  const { version } = useParams()
  const local = getVersionBySlug(version)
  const validRemoteVersion = !local && stableVersion(version) === version
  const { releases: published, status, retry } = usePublishedReleases(validRemoteVersion)
  const remote = validRemoteVersion ? published.find(release => release.version === version) : null
  const versionData = localizeRelease(local, lang)

  if (remote) {
    const release = localizePublished(remote, lang)
    const date = new Date(release.date).toLocaleDateString(t('changelogPage.locale'), { day:'numeric', month:'long', year:'numeric', timeZone:'UTC' })
    return <div data-imported-release-detail={release.version} className="min-h-screen bg-white pb-16 pt-24 dark:bg-gray-950">
      <SEO title={t('changelogPage.versionSeoTitle', { version: release.version })} description={t('changelogPage.versionSeoDescription', { title: release.title, version: release.version })} locale={lang} url={`/browser/changelog/${release.version}`} />
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Link to="/browser/changelog" className="site-focus mb-8 inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-gray-600 hover:text-blue-700 dark:text-gray-400 dark:hover:text-blue-300"><ArrowLeft className="size-4" aria-hidden="true" />{t('changelogPage.allUpdates')}</Link>
        <header className="mb-10">
          <div className="mb-4 flex flex-wrap items-center gap-3"><Badge variant="version" className="px-4 py-1.5 text-lg">v{release.version}</Badge><p className="flex items-center gap-2 text-gray-500 dark:text-gray-400"><Calendar className="size-4" aria-hidden="true" /><time dateTime={release.date}>{date}</time></p></div>
          <h1 className="mb-3 break-words text-4xl font-bold text-gray-900 dark:text-white sm:text-5xl">{release.title}</h1>
          <PublishedLanguageNote release={release} /><ReleaseSourceLink release={release} />
        </header>
        <PublishedReleaseNotes release={release} />
        <div className="mt-12 flex justify-center"><Button to="/browser/changelog" variant="secondary" className="gap-2"><ArrowLeft className="size-4" aria-hidden="true" />{t('changelogPage.backToListLong')}</Button></div>
      </div>
    </div>
  }
  if (validRemoteVersion && status !== 'ready') {
    const unavailable = status === 'unavailable'
    return <div className="flex min-h-screen items-center justify-center bg-white px-4 pb-16 pt-24 dark:bg-gray-950">
      <SEO title={t('changelogPage.versionSeoTitle', {version})} url={`/browser/changelog/${version}`} robots="noindex, follow" />
      <div className="max-w-md text-center"><h1 className="mb-4 text-3xl font-bold text-gray-900 dark:text-white">VKify v{version}</h1><p role="status" className="mb-6 text-gray-600 dark:text-gray-400">{t(unavailable ? 'changelogPage.syncUnavailable' : 'changelogPage.syncLoading')}</p>
        <div className="flex flex-wrap justify-center gap-3">{unavailable && <Button onClick={retry}>{t('changelogPage.retrySync')}</Button>}<Button to="/browser/changelog" variant="secondary">{t('changelogPage.backToList')}</Button><a className="site-focus inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-blue-700 dark:text-blue-300" href={RELEASES_WEB} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">GitHub Releases</a></div>
      </div>
    </div>
  }

  if (!versionData) {
    return (
      <div className="min-h-screen pt-24 pb-16 flex items-center justify-center bg-white dark:bg-gray-950">
        <SEO title={t('changelogPage.versionNotFound')} url="/browser/changelog" robots="noindex, follow" />
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
            {t('changelogPage.versionNotFound')}
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            {t('changelogPage.versionNotFoundText', { version })}
          </p>
          <Button to="/browser/changelog">
            <ArrowLeft className="w-4 h-4 mr-2" />
            {t('changelogPage.backToList')}
          </Button>
        </div>
      </div>
    )
  }

  const { version: ver, date, title, changes } = versionData

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString(t('changelogPage.locale'), {
      day: 'numeric',
      month: 'long',
      year: 'numeric', timeZone: 'UTC',
    })
  }

  const sections = [
    {
      key: 'new',
      title: t('changelogPage.sectionNew'),
      icon: Sparkles,
      iconColor: 'text-green-500',
      bgColor: 'bg-green-100 dark:bg-green-900/30',
      dotColor: 'bg-green-500',
    },
    {
      key: 'fixed',
      title: t('changelogPage.sectionFixed'),
      icon: Bug,
      iconColor: 'text-red-500',
      bgColor: 'bg-red-100 dark:bg-red-900/30',
      dotColor: 'bg-red-500',
    },
    {
      key: 'improved',
      title: t('changelogPage.sectionImproved'),
      icon: Zap,
      iconColor: 'text-blue-500',
      bgColor: 'bg-blue-100 dark:bg-blue-900/30',
      dotColor: 'bg-blue-500',
    },
  ]

  return (
    <div className="min-h-screen pt-24 pb-16 bg-white dark:bg-gray-950">
      <SEO
        title={t('changelogPage.versionSeoTitle', { version: ver })}
        description={t('changelogPage.versionSeoDescription', { title, version: ver })}
        locale={lang}
        url={`/browser/changelog/${ver}`}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back Link */}
        <div className="mb-8">
          <Link
            to="/browser/changelog"
            className="inline-flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-[#0077ff] dark:hover:text-[#0077ff] transition-colors group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            {t('changelogPage.allUpdates')}
          </Link>
        </div>

        {/* Header */}
        <div className="mb-12">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <Badge variant="version" className="text-lg px-4 py-1.5">
              v{ver}
            </Badge>
            <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
              <Calendar className="w-4 h-4" />
              {formatDate(date)}
            </div>
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 dark:text-white">
            {title}
          </h1>
        </div>

        {/* Changes */}
        <div className="space-y-8">
          {sections.map((section, sectionIndex) => {
            const items = changes[section.key]
            if (!items || items.length === 0) return null

            return (
              <motion.div
                key={section.key}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: sectionIndex * 0.1 }}
                className="p-6 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900"
              >
                <div className="flex items-center gap-3 mb-6">
                  <div className={`w-10 h-10 rounded-xl ${section.bgColor} flex items-center justify-center`}>
                    <section.icon className={`w-5 h-5 ${section.iconColor}`} />
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                    {section.title}
                  </h2>
                </div>

                <ul className="space-y-3">
                  {items.map((item, index) => (
                    <li 
                      key={index}
                      className="flex items-start gap-3 p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50"
                    >
                      <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${section.dotColor}`} />
                      <span className="text-gray-700 dark:text-gray-300">{item}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            )
          })}
        </div>

        {/* Known Issues */}
        <div className="mt-8 p-6 rounded-2xl border border-yellow-200 dark:border-yellow-900/50 bg-yellow-50 dark:bg-yellow-900/20">
          <div className="flex items-center gap-3 mb-4">
            <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-500" />
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              {t('changelogPage.knownIssuesTitle')}
            </h3>
          </div>
          <p className="text-gray-600 dark:text-gray-400">
            {t('changelogPage.knownIssuesText')}
            <a
              href="https://github.com/rianvy/vkify/issues" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-[#0077ff] hover:underline"
            >
              GitHub Issues
            </a>.
          </p>
        </div>

        {/* Navigation */}
        <div className="mt-12 flex justify-center">
          <Button to="/browser/changelog" variant="secondary" className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            {t('changelogPage.backToListLong')}
          </Button>
        </div>
      </div>
    </div>
  )
}