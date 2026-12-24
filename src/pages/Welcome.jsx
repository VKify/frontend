/**
 * Welcome.jsx — страница после установки расширения.
 *
 * Функциональность:
 *   - Живой статус расширения (определяется через postMessage bridge)
 *   - Версия расширения
 *   - Выбор популярных тем с мгновенным применением в расширении
 *   - Быстрые настройки: тема VK, блокировка рекламы, трекеры
 *   - Ссылки на сообщества
 */
import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import {
  ExternalLink,
  Settings,
  Palette,
  Shield,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Loader2,
  Plug,
  Eye,
  Bug,
  Download,
  Sparkles,
  Video,
  Music2,
  Image,
  Clapperboard,
  History,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import SEO from '../components/common/SEO'
import InstallButton from '../components/common/InstallButton'
import { TelegramIcon, VKIcon, GitHubIcon } from '../components/common/SocialIcons'
import { useExtension } from '../hooks/useExtension'
import config from '../config'
import { themes } from '../data/themes'
import { useTranslation } from '../i18n'

const FEATURED_IDS = [
  'mocha',
  'nord',
  'dracula',
  'tokyo-night',
  'gruvbox',
  'github-dark',
]

const featuredThemes = FEATURED_IDS
  .map(id => themes.find(t => t.id === id))
  .filter(Boolean)

const DOWNLOAD_FEATURES = [
  { id: 'video_download', Icon: Video },
  { id: 'audio_download', Icon: Music2 },
  { id: 'clip_download', Icon: Clapperboard },
  { id: 'photo_download', Icon: Image },
  { id: 'story_download', Icon: History },
]

function ExtensionStatusBadge({ detected, version }) {
  const { t } = useTranslation()
  if (detected === null) {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold
        bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400">
        <Loader2 aria-hidden="true" className="w-3 h-3 motion-safe:animate-spin" />
        {t('welcome.detecting')}
      </span>
    )
  }
  if (detected) {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold
        bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400">
        <CheckCircle2 className="w-3.5 h-3.5" />
        {version ? t('welcome.installed', { version }) : t('welcome.installedNoVersion')}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold
      bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400">
      <XCircle className="w-3.5 h-3.5" />
      {t('welcome.notFound')}
    </span>
  )
}

function ThemePickCard({ theme, selected, confirmed, blocked, onClick }) {
  const { bg, accent, card: cardColor } = theme.preview
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-disabled={blocked}
      onClick={() => { if (!blocked) onClick() }}
      className={`relative group min-w-0 rounded-2xl overflow-hidden text-left transition-shadow duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-500
        ${blocked ? 'cursor-wait' : 'hover:shadow-lg motion-safe:hover:-translate-y-0.5 motion-safe:transition-transform'}
        ${selected ? 'ring-2 ring-blue-500 ring-offset-2 ring-offset-white dark:ring-offset-gray-900' : ''}`}
    >
      {/* Мини-превью */}
      <div className="h-20 relative" style={{ background: bg }}>
        <div className="absolute inset-2 flex flex-col gap-1">
          <div className="rounded px-1.5 py-1 flex items-center gap-1" style={{ background: cardColor }}>
            <div className="w-2 h-2 rounded-full" style={{ background: accent }} />
            <div className="flex-1 h-0.5 rounded-full opacity-30" style={{ background: accent }} />
          </div>
          <div className="rounded px-1.5 py-1 flex-1" style={{ background: cardColor }}>
            <div className="h-0.5 w-4/5 rounded-full opacity-30 mb-0.5" style={{ background: accent }} />
            <div className="h-0.5 w-3/5 rounded-full opacity-20" style={{ background: accent }} />
          </div>
        </div>
        {confirmed && (
          <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-black/30">
            <CheckCircle2 className="w-6 h-6 text-white drop-shadow" />
          </div>
        )}
      </div>
      {/* Название */}
      <div className="flex min-h-11 items-center px-2 py-1.5 bg-white dark:bg-gray-900 border border-t-0 border-gray-200 dark:border-gray-800 rounded-b-2xl">
        <p className="text-xs font-semibold leading-tight text-gray-800 dark:text-gray-200 break-words">{theme.name}</p>
      </div>
    </button>
  )
}

function Toggle({ checked, onChange, disabled, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={checked}
      aria-disabled={disabled}
      onClick={() => { if (!disabled) onChange(!checked) }}
      className={`inline-flex h-11 min-w-11 shrink-0 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
    >
      <span aria-hidden="true" className={`relative block h-6 w-11 rounded-full transition-colors ${checked ? 'bg-[#006de8]' : 'bg-gray-300 dark:bg-gray-700'}`}>
        <span className={`absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow-sm motion-safe:transition-transform ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
      </span>
    </button>
  )
}

const feedbackStyles = {
  detecting: { Icon: Loader2, color: 'text-gray-600 dark:text-gray-300' },
  'not-installed': { Icon: Plug, color: 'text-amber-800 dark:text-amber-300' },
  selected: { Icon: Palette, color: 'text-blue-700 dark:text-blue-300' },
  saving: { Icon: Loader2, color: 'text-blue-700 dark:text-blue-300' },
  saved: { Icon: CheckCircle2, color: 'text-emerald-700 dark:text-emerald-300' },
  error: { Icon: XCircle, color: 'text-red-700 dark:text-red-300' },
}

// Keep the live region mounted; a result is announced only when its text
// changes, and retry/apply remains a separate keyboard-accessible control.
function SaveFeedback({ phase = 'idle', message, actionLabel, onAction, actionDisabled = false }) {
  const style = feedbackStyles[phase]
  const Icon = style?.Icon
  const statusRef = useRef(null)
  return (
    <div className={message ? 'mt-4 flex flex-wrap items-center justify-between gap-2' : ''}>
      <p ref={statusRef} tabIndex={-1} role="status" aria-live="polite" aria-atomic="true" data-save-state={phase}
        className={message ? `flex min-w-0 flex-1 items-start gap-2 text-sm leading-relaxed ${style?.color || ''}` : ''}>
        {message && <>{Icon && <Icon aria-hidden="true" className={`mt-0.5 size-4 shrink-0 ${phase === 'saving' || phase === 'detecting' ? 'motion-safe:animate-spin' : ''}`} />}<span>{message}</span></>}
      </p>
      {actionLabel && (
        <button type="button" aria-disabled={actionDisabled} onClick={() => {
          if (actionDisabled) return
          statusRef.current?.focus({ preventScroll: true })
          onAction()
        }}
          className="inline-flex min-h-11 shrink-0 items-center rounded-xl border border-blue-500/30 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-500/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 dark:text-blue-300">
          {actionLabel}
        </button>
      )}
    </div>
  )
}

function SettingsFeedback({ feedback, retry, disabled }) {
  const { t } = useTranslation()
  const phase = feedback?.phase || 'idle'
  const message = phase === 'saving' ? t('welcome.settingsSaving')
    : phase === 'saved' ? t('welcome.settingsSaved')
      : phase === 'error' ? t('welcome.saveError') : ''
  return <SaveFeedback phase={phase} message={message} actionLabel={phase === 'error' ? t('welcome.retrySave') : undefined}
    onAction={() => retry(feedback.action)} actionDisabled={disabled} />
}

export default function Welcome() {
  const { t } = useTranslation()
  const reduced = useReducedMotion()
  const { detected, version, settings, saveSettings, checkConnection } = useExtension({ verifyLegacyAcknowledgements: true })

  const [selectedTheme, setSelectedTheme] = useState(null)
  const [feedback, setFeedback] = useState({})
  const activeRequest = useRef(null)
  const connectionStatusRef = useRef(null)
  const ready = detected === true
  const notConnected = detected === false
  const busy = Object.values(feedback).some(result => result?.phase === 'saving')
  const controlsDisabled = !ready || busy

  // One write at a time across themes and switches; the ref also guards
  // rapid activations before React can render the disabled state.
  useEffect(() => () => { activeRequest.current = null }, [])

  async function runSave(action) {
    if (!ready || activeRequest.current) return
    const token = {}
    activeRequest.current = token
    setFeedback(prev => ({ ...prev, [action.section]: { phase: 'saving', action } }))
    let saved = false
    try {
      saved = await saveSettings(action.partial)
    } catch { /* bridge unavailable */ }
    if (activeRequest.current !== token) return
    activeRequest.current = null
    setFeedback(prev => ({ ...prev, [action.section]: { phase: saved ? 'saved' : 'error', action } }))
  }

  function applyTheme(theme) {
    if (activeRequest.current) return
    setSelectedTheme(theme.id)
    if (ready) {
      runSave({ section: 'themes', themeId: theme.id, partial: theme.config })
    } else {
      // Local selection is a preview, not a queued write. Wait for the user
      // to explicitly apply it once the extension is detected.
      setFeedback(prev => ({ ...prev, themes: null }))
    }
  }

  const chosen = featuredThemes.find(theme => theme.id === selectedTheme)
  const themeResult = feedback.themes?.action.themeId === selectedTheme ? feedback.themes : null
  const themePhase = themeResult?.phase || (chosen ? (ready ? 'selected' : detected === null ? 'detecting' : 'not-installed') : 'idle')
  const themeMessages = {
    detecting: 'welcome.themeChecking',
    'not-installed': 'welcome.themeNotInstalled',
    selected: 'welcome.themeSelected',
    saving: 'welcome.themeSaving',
    saved: 'welcome.themeApplied',
    error: 'welcome.saveError',
  }
  const themeMessage = themeMessages[themePhase] ? t(themeMessages[themePhase], { name: chosen?.name }) : ''
  const themeAction = themePhase === 'error' ? t('welcome.retrySave') : themePhase === 'selected' ? t('welcome.applyChosenTheme') : undefined

  const adProtectionEnabled = ['block_left_ads', 'block_feed_ads_api']
    .every(key => settings[key] ?? true)

  function setAdProtection(enabled) {
    runSave({ section: 'quick', partial: { block_left_ads: enabled, block_feed_ads_api: enabled } })
  }

  const allDownloadsEnabled = DOWNLOAD_FEATURES.every(({ id }) => settings[id] ?? false)

  function setAllDownloads(enabled) {
    runSave({ section: 'downloads', partial: Object.fromEntries(DOWNLOAD_FEATURES.map(({ id }) => [id, enabled])) })
  }

  function setToggle(section, key, enabled) {
    runSave({ section, partial: { [key]: enabled } })
  }

  return (
    <div className="relative min-h-screen overflow-hidden pt-24 pb-16 bg-gradient-to-b from-blue-50 via-white to-slate-50 dark:from-gray-900 dark:via-gray-950 dark:to-slate-950">
      <SEO
        title={t('welcome.seoTitle')}
        description={t('welcome.seoDescription')}
      />

      <div className="pointer-events-none absolute -top-36 -left-28 h-96 w-96 rounded-full bg-[#0077ff]/15 blur-3xl" />
      <div className="pointer-events-none absolute top-72 -right-40 h-[28rem] w-[28rem] rounded-full bg-violet-500/10 blur-3xl" />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">

        <motion.div
          initial={reduced ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-[2rem] border border-white/70 bg-white/80 p-7 shadow-2xl shadow-blue-950/5 backdrop-blur-xl dark:border-white/10 dark:bg-gray-900/75 sm:p-10 lg:p-12"
        >
          <div className="absolute left-1/2 top-0 h-40 w-96 -translate-x-1/2 rounded-full bg-[#0077ff]/15 blur-3xl" />
          <div className="relative mx-auto max-w-3xl text-center">
            <motion.div
              initial={reduced ? false : { opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0077ff] shadow-xl shadow-blue-500/25"
            >
              <Sparkles className="h-8 w-8 text-white" />
            </motion.div>

            <div className="mb-5 flex flex-wrap items-center justify-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#0077ff]/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-[#0077ff]">
                {t(ready ? 'welcome.kicker' : 'welcome.setupKicker')}
              </span>
              <div ref={connectionStatusRef} tabIndex={-1} role="status" aria-live="polite" aria-atomic="true" data-connection={ready ? 'ready' : notConnected ? 'not-installed' : 'detecting'}>
                <ExtensionStatusBadge detected={detected} version={version} />
              </div>
            </div>

            <h1 className="mb-4 text-4xl font-black tracking-tight text-gray-950 dark:text-white sm:text-6xl">
              {t('welcome.titlePre')}{' '}
              <span className="text-[#0077ff]">{t('welcome.titleAccent')}</span>
            </h1>
            <p className="mx-auto max-w-2xl text-lg leading-relaxed text-gray-600 dark:text-gray-300">
              {t('welcome.subtitle')}
            </p>
          </div>

          {/* Баннер «расширение не найдено» */}
          <AnimatePresence>
            {notConnected && (
              <motion.div
                initial={reduced ? false : { opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: reduced ? 0 : 0.2 }}
                className="relative mt-6"
              >
                <div className="mx-auto max-w-lg rounded-xl border border-amber-200 bg-amber-50 p-4 text-left dark:border-amber-700/50 dark:bg-amber-900/20">
                  <div className="flex items-start gap-3">
                    <Plug aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-400" />
                    <p className="text-sm leading-relaxed text-amber-800 dark:text-amber-300">{t('welcome.notConnectedHint')}</p>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <InstallButton size="md" label={t('welcome.installExtension')} className="w-full sm:w-auto" />
                    <button type="button" onClick={() => {
                      connectionStatusRef.current?.focus({ preventScroll: true })
                      checkConnection()
                    }}
                      className="min-h-11 rounded-xl px-3 py-2 text-sm font-semibold text-amber-800 hover:bg-amber-500/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 dark:text-amber-200">
                      {t('welcome.checkAgain')}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        <motion.section
          initial={reduced ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm"
        >
          <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Palette className="w-5 h-5 text-[#0077ff]" />
              {t('welcome.popularThemes')}
            </h2>
            <Link
              to="/themes"
              className="text-sm text-[#0077ff] hover:underline font-medium flex items-center gap-1"
            >
              {t('welcome.allThemes')} <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div role="group" aria-label={t('welcome.popularThemes')} aria-busy={themePhase === 'saving'} className="grid grid-cols-2 min-[420px]:grid-cols-3 lg:grid-cols-6 gap-3">
            {featuredThemes.map(theme => (
              <ThemePickCard
                key={theme.id}
                theme={theme}
                selected={selectedTheme === theme.id}
                confirmed={selectedTheme === theme.id && themePhase === 'saved'}
                blocked={busy}
                onClick={() => applyTheme(theme)}
              />
            ))}
          </div>

          {/* Результат сохранения */}
          <SaveFeedback phase={themePhase} message={themeMessage} actionLabel={themeAction} actionDisabled={controlsDisabled}
            onAction={() => {
              if (themeResult?.phase === 'error') runSave(themeResult.action)
              else if (chosen) applyTheme(chosen)
            }} />
        </motion.section>

        <motion.section
          initial={reduced ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-8"
        >
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-bold text-gray-900 dark:text-white">
                <Download className="h-5 w-5 text-[#0077ff]" />
                {t('welcome.downloads.title')}
              </h2>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{t('welcome.downloads.subtitle')}</p>
            </div>
            <div className="flex items-center gap-3 text-sm font-medium text-gray-700 dark:text-gray-200">
              {t('welcome.downloads.enableAll')}
              <Toggle checked={allDownloadsEnabled} onChange={setAllDownloads} disabled={controlsDisabled} label={t('welcome.downloads.enableAll')} />
            </div>
          </div>

          <div role="group" aria-label={t('welcome.downloads.title')} aria-busy={feedback.downloads?.phase === 'saving'} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {DOWNLOAD_FEATURES.map(({ id, Icon }) => (
              <div key={id} className="flex items-center justify-between gap-3 rounded-2xl bg-gray-50 p-4 dark:bg-gray-800/60 lg:flex-col lg:items-start">
                <div className="flex min-w-0 items-center gap-3 lg:block">
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-[#0077ff]/10 lg:mb-4">
                    <Icon className="h-5 w-5 text-[#0077ff]" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{t(`welcome.downloads.items.${id}.title`)}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-gray-500 dark:text-gray-400">{t(`welcome.downloads.items.${id}.desc`)}</p>
                  </div>
                </div>
                <div className="lg:mt-auto lg:self-end">
                  <Toggle
                    checked={settings[id] ?? false}
                    onChange={enabled => setToggle('downloads', id, enabled)}
                    disabled={controlsDisabled}
                    label={t(`welcome.downloads.items.${id}.title`)}
                  />
                </div>
              </div>
            ))}
          </div>
          <SettingsFeedback feedback={feedback.downloads} retry={runSave} disabled={controlsDisabled} />
        </motion.section>

        <motion.section
          initial={reduced ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm"
        >
          <div className="mb-5">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Settings className="w-5 h-5 text-[#0077ff]" />
              {t('welcome.quickSettings')}
            </h2>
            <p className="mt-2 max-w-3xl text-sm text-gray-500 dark:text-gray-400">{t('welcome.quickSettingsSubtitle')}</p>
          </div>

          <div role="group" aria-label={t('welcome.quickSettings')} aria-busy={feedback.quick?.phase === 'saving'} className="divide-y divide-gray-100 dark:divide-gray-800">

            {/* Единый пользовательский переключатель включает все слои блокировки рекламы. */}
            <div className="flex items-center justify-between py-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#0077ff]/10 flex items-center justify-center flex-shrink-0">
                  <Shield className="w-5 h-5 text-[#0077ff]" />
                </div>
                <div>
                  <p className="font-medium text-gray-900 dark:text-white text-sm">{t('welcome.settings.ad_protection.title')}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{t('welcome.settings.ad_protection.desc')}</p>
                </div>
              </div>
              <Toggle
                checked={adProtectionEnabled}
                onChange={setAdProtection}
                disabled={controlsDisabled}
                label={t('welcome.settings.ad_protection.title')}
              />
            </div>

            {/* Трекеры */}
            <div className="flex items-center justify-between py-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#0077ff]/10 flex items-center justify-center flex-shrink-0">
                  <Bug className="w-5 h-5 text-[#0077ff]" />
                </div>
                <div>
                  <p className="font-medium text-gray-900 dark:text-white text-sm">{t('welcome.settings.block_trackers.title')}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{t('welcome.settings.block_trackers.desc')}</p>
                </div>
              </div>
              <Toggle
                checked={settings.block_trackers ?? true}
                onChange={enabled => setToggle('quick', 'block_trackers', enabled)}
                disabled={controlsDisabled}
                label={t('welcome.settings.block_trackers.title')}
              />
            </div>

            {/* Компактный режим */}
            <div className="flex items-center justify-between py-4 last:pb-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#0077ff]/10 flex items-center justify-center flex-shrink-0">
                  <Eye className="w-5 h-5 text-[#0077ff]" />
                </div>
                <div>
                  <p className="font-medium text-gray-900 dark:text-white text-sm">{t('welcome.settings.compact_spacing.title')}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{t('welcome.settings.compact_spacing.desc')}</p>
                </div>
              </div>
              <Toggle
                checked={settings.compact_spacing ?? false}
                onChange={enabled => setToggle('quick', 'compact_spacing', enabled)}
                disabled={controlsDisabled}
                label={t('welcome.settings.compact_spacing.title')}
              />
            </div>

          </div>
          <SettingsFeedback feedback={feedback.quick} retry={runSave} disabled={controlsDisabled} />
        </motion.section>

        <motion.section
          initial={reduced ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-5 text-center">{t('welcome.howStart')}</h2>
          <div className="grid sm:grid-cols-3 gap-4">
            {[Palette, ExternalLink, Download].map((Icon, i) => {
              const s = t('welcome.steps')[i]
              return (
                <motion.div
                  key={i}
                  initial={reduced ? false : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.45 + i * 0.08 }}
                  className="relative p-5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm"
                >
                  <div className="absolute -top-3 -left-3 w-7 h-7 rounded-full bg-[#0077ff] text-white text-xs font-bold flex items-center justify-center shadow">
                    {i + 1}
                  </div>
                  <div className="w-11 h-11 mb-3 rounded-xl bg-[#0077ff]/10 flex items-center justify-center">
                    <Icon className="w-5 h-5 text-[#0077ff]" />
                  </div>
                  <p className="font-semibold text-gray-900 dark:text-white text-sm mb-1">{s.title}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{s.desc}</p>
                </motion.div>
              )
            })}
          </div>
        </motion.section>

        <motion.div
          initial={reduced ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55 }}
          className="text-center"
        >
          <a
            href="https://vk.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl
              bg-[#0077ff] hover:bg-blue-600 text-white font-bold text-base shadow-xl shadow-blue-500/25
              transition-all duration-200 hover:-translate-y-0.5 hover:shadow-2xl hover:shadow-blue-500/30"
          >
            {t('welcome.openVk')}
            <ExternalLink className="w-5 h-5" />
          </a>
        </motion.div>

        <motion.section
          initial={reduced ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-5 text-center">{t('welcome.resources')}</h2>
          <div className="grid sm:grid-cols-3 gap-4">
            {[
              { id: 'telegram', Icon: TelegramIcon, href: config.links.telegram, bg: 'bg-[#0088cc]' },
              { id: 'vk',       Icon: VKIcon,       href: config.links.vk,       bg: 'bg-[#0077ff]' },
              { id: 'github',   Icon: GitHubIcon,   href: config.links.github,   bg: 'bg-gray-800 dark:bg-gray-700' },
            ].map(({ id, Icon, href, bg }) => (
              <a
                key={id}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-4 p-4 rounded-2xl bg-white dark:bg-gray-900
                  border border-gray-200 dark:border-gray-800 hover:shadow-lg hover:border-gray-300
                  dark:hover:border-gray-700 transition-all duration-200"
              >
                <div className={`w-11 h-11 rounded-xl ${bg} flex items-center justify-center shadow flex-shrink-0`}>
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 dark:text-white text-sm group-hover:text-[#0077ff] transition-colors">{t(`welcome.links.${id}.title`)}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{t(`welcome.links.${id}.desc`)}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-[#0077ff] group-hover:translate-x-1 transition-all flex-shrink-0" />
              </a>
            ))}
          </div>
        </motion.section>

      </div>
    </div>
  )
}
