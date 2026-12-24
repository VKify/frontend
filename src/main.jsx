import React from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { BrowserRouter } from 'react-router-dom'
import { AnimatePresence, MotionConfig } from 'framer-motion'
import { HelmetProvider } from 'react-helmet-async'
import App, { preloadEntryRoute } from './App'
import { ThemeProvider } from './context/ThemeContext'
import { LanguageProvider } from './i18n'
import ErrorBoundary from './components/common/ErrorBoundary'
import './styles/index.css'

const container = document.getElementById('root')
const isPrerender = Boolean(window.__PRERENDER_INJECTED?.isPrerender)
const isSnapshot = Boolean(container.firstElementChild)

const app = (
  <React.StrictMode>
    <ErrorBoundary>
      <HelmetProvider>
        <BrowserRouter future={{ v7_startTransition: true }}>
          <LanguageProvider>
            <ThemeProvider>
              <MotionConfig reducedMotion="user">
                {isPrerender || isSnapshot ? <AnimatePresence initial={false}><App /></AnimatePresence> : <App />}
              </MotionConfig>
            </ThemeProvider>
          </LanguageProvider>
        </BrowserRouter>
      </HelmetProvider>
    </ErrorBoundary>
  </React.StrictMode>
)

// @prerenderer/renderer-puppeteer serializes a createRoot DOM after effects.
// It contains neither React SSR Suspense markers nor server useId values;
// hydrateRoot is only valid for renderToString/renderToPipeableStream output.
// Keep the useful static DOM visible until its page module has loaded, then
// replace it in one commit without repeating entry reveal animations.
async function mount() {
  if (isSnapshot || isPrerender) await preloadEntryRoute(window.location.pathname)
  const root = createRoot(container)
  if (isSnapshot) flushSync(() => root.render(app))
  else root.render(app)
}

mount().catch(error => {
  console.error('VKify entry could not start', error)
  // Cached snapshots remain readable when a newer deployment removes a chunk.
  const retry = document.createElement('button')
  retry.type = 'button'
  retry.className = 'site-primary-action rounded-xl px-5 py-3 m-4'
  retry.textContent = document.documentElement.lang === 'en' ? 'Reload page' : 'Перезагрузить страницу'
  retry.addEventListener('click', () => window.location.reload())
  container.prepend(retry)
})