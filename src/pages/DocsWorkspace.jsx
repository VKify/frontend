import { Route, Routes, useParams } from 'react-router-dom'
import Docs from './Docs'
import PlatformDocs from './PlatformDocs'
import WebWallpaperGuide from './WebWallpaperGuide'
import { DocsMotionProvider } from '../components/docs/DocsMotion'

function Section() {
  const { slug } = useParams()
  if (slug === 'lampa') return <Docs platform="lampa" />
  if (['android', 'android-tv', 'desktop'].includes(slug)) return <PlatformDocs platform={slug} />
  return <Docs />
}

// Keep the documentation as one lazy workspace. Switching between actual
// guides no longer suspends the main content or downloads another route chunk.
export default function DocsWorkspace() {
  return <DocsMotionProvider><Routes>
    <Route index element={<PlatformDocs />} />
    <Route path="web-wallpapers" element={<WebWallpaperGuide />} />
    <Route path=":slug" element={<Section />} />
  </Routes></DocsMotionProvider>
}
