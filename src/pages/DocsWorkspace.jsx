import { Outlet, Route, Routes, useLocation, useParams } from 'react-router-dom'
import Docs from './Docs'
import PlatformDocs from './PlatformDocs'
import WebWallpaperGuide from './WebWallpaperGuide'
import { DocsMotionProvider } from '../components/docs/DocsMotion'
import DocsToolbar from '../components/docs/DocsToolbar'
import { BACKGROUND_DOC } from '../data/legacyWallpaperRoutes'
import { useTranslation } from '../i18n'

function Section() {
  const { slug } = useParams()
  if (slug === 'lampa') return <Docs platform="lampa" />
  if (['android', 'android-tv', 'desktop'].includes(slug)) return <PlatformDocs platform={slug} />
  return <Docs />
}

// The document changes, not the workspace. Keeping this shell and toolbar
// mounted preserves their position, the platform strip's scroll and focus.
function DocsPageShell() {
  const { pathname } = useLocation()
  const { lang } = useTranslation()
  const slug = pathname.split('/').filter(Boolean).at(-1)
  const standalone = slug === 'web-wallpapers'
  const active = ['lampa', 'android', 'android-tv', 'desktop'].includes(slug) ? slug : 'browser'
  return <div className="relative min-h-screen bg-white pb-20 pt-24 dark:bg-gray-950">
    {!standalone && <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[420px] overflow-hidden">
      <div className="absolute left-1/2 top-[-140px] h-[360px] w-[760px] max-w-[130vw] -translate-x-1/2 rounded-full bg-[#0077ff]/15 blur-[120px] dark:bg-[#0077ff]/25" />
    </div>}
    <div data-docs-shell className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <DocsToolbar active={active} back={standalone ? BACKGROUND_DOC : undefined} label={standalone ? (lang === 'ru' ? 'Настройка фона' : 'Background settings') : undefined} />
      <Outlet />
    </div>
  </div>
}
// Keep the documentation as one lazy workspace. Switching between actual
// guides no longer suspends the main content or downloads another route chunk.
export default function DocsWorkspace() {
  return <DocsMotionProvider><Routes>
    <Route index element={<PlatformDocs />} />
    <Route element={<DocsPageShell />}>
      <Route path="web-wallpapers" element={<WebWallpaperGuide />} />
      <Route path=":slug" element={<Section />} />
    </Route>
  </Routes></DocsMotionProvider>
}
