import React from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { LanguageProvider } from '../src/i18n'
import VkMockup from '../src/components/common/VkMockup'

// Render exactly the public site's explanatory preview, not a VK account.
window.renderVkifyOgPreview = ({ bg, accent, name }) => {
  const mount = document.querySelector('#theme-preview')
  const root = createRoot(mount)
  flushSync(() => root.render(<LanguageProvider><VkMockup bg={bg} accent={accent}
    previewWidth={940} settings={{ block_depth: true }}
    demoProfile={{ lang: 'ru', subtitle: name }} /></LanguageProvider>))
}
