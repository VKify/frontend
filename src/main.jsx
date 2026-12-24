import React from 'react'
import { hydrateRoot, createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { HelmetProvider } from 'react-helmet-async'
import App from './App'
import { ThemeProvider } from './context/ThemeContext'
import { LanguageProvider } from './i18n'
import ErrorBoundary from './components/common/ErrorBoundary'
import './styles/index.css'

const container = document.getElementById('root')

const app = (
  <React.StrictMode>
    <ErrorBoundary>
      <HelmetProvider>
        <BrowserRouter future={{ v7_startTransition: true }}>
          <LanguageProvider>
            <ThemeProvider>
              <MotionConfig reducedMotion="user"><App /></MotionConfig>
            </ThemeProvider>
          </LanguageProvider>
        </BrowserRouter>
      </HelmetProvider>
    </ErrorBoundary>
  </React.StrictMode>
)

// Если страница пре-рендерена — hydrate, иначе — render
if (container.hasChildNodes()) {
  hydrateRoot(container, app)
} else {
  createRoot(container).render(app)
}