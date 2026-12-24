import { useEffect, useState } from 'react'
import config from '../config'

// Browser family and extension capability are separate concerns. UA cannot
// reliably detect every Android Chromium fork, so ambiguous browsers keep the
// explicit installation options. Standard mobile Chrome and iOS get a handoff.
export function detectBrowser(ua = typeof navigator === 'undefined' ? '' : navigator.userAgent) {
  if (/firefox|fxios/i.test(ua)) return 'firefox'
  if (/edg(?:e|a|ios)?\//i.test(ua)) return 'edge'
  if (/opr\/|opera/i.test(ua)) return 'opera'
  return 'chrome'
}

export function needsDesktopHandoff(ua, platform = '', touches = 0, brands = []) {
  if (/iPhone|iPad|iPod/i.test(ua) || (platform === 'MacIntel' && touches > 1)) return true
  if (!/Android/i.test(ua)) return false
  // Only identify the standard Google Chrome UA; known extension-capable
  // clients and uncertain variants can still choose their own store.
  if (/Firefox|EdgA|OPR|Opera|SamsungBrowser|YaBrowser|Kiwi|Vivaldi|Brave|Chromium|Quetta|Lemur|Waterfox|DuckDuckGo|UCBrowser|; wv\)/i.test(ua)) return false
  if (brands.length && !brands.some(({ brand }) => brand === 'Google Chrome')) return false
  return /Chrome\/[\d.]+.*Safari\//i.test(ua)
}

export function installTargetFor(browser) {
  if (browser === 'firefox') return { store: 'firefox', href: '/firefox', logo: 'firefox', internal: true }
  return { store: 'chrome', href: config.links.chromeWebStore, logo: 'chrome' }
}

export const INSTALL_OPTIONS = [
  { id: 'chrome', store: 'Chrome Web Store', get href() { return config.links.chromeWebStore } },
  { id: 'firefox', store: 'VKify', href: '/firefox', internal: true },
]

export const DESKTOP_INSTALL_URL = 'https://vkify.ru/browser'

export function useInstall() {
  const [device, setDevice] = useState({ browser: 'chrome', handoff: false })
  useEffect(() => {
    const { userAgent, platform, maxTouchPoints, userAgentData } = navigator
    setDevice({
      browser: detectBrowser(userAgent),
      handoff: needsDesktopHandoff(userAgent, platform, maxTouchPoints, userAgentData?.brands || []),
    })
  }, [])
  return { ...device, ...installTargetFor(device.browser) }
}
