#!/usr/bin/env node
/**
 * Verify Welcome against the adjacent extension's actual site-bridge and
 * authoritative schema/presets, not a reimplementation of the bridge.
 *
 * npm run test:welcome-bridge -- <Vite client build dir> [extension checkout]
 * Optional VKIFY_TEST_CHROME=<existing executable>
 *
 * Bundles source in memory. All storage data, replies, and tab reloads are
 * synthetic. No real VK session, extension storage, media, or network access.
 * The extension checkout is read-only and its own build is not run.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { build } from 'esbuild'
import puppeteer from 'puppeteer'
import { themes } from '../src/data/themes.js'

const buildDir = path.resolve(process.argv[2] || 'dist')
const extension = path.resolve(process.argv[3] || '../vkify-extension')
await fs.access(path.join(buildDir, 'index.html'))
const websiteLogo = await fs.readFile(new URL('../src/components/common/Logo.jsx', import.meta.url), 'utf8')
const extensionIcons = await fs.readFile(path.join(extension, 'src/popup/components/icons/Icons.tsx'), 'utf8')
const extensionLogo = extensionIcons.slice(extensionIcons.indexOf('export const VKifyLogo ='), extensionIcons.indexOf('// Brand icons for external links'))
const paths = source => [...source.matchAll(/<path\s+d="([^"]+)"/g)].map(match => match[1])
assert.equal(paths(websiteLogo).length, 2)
assert.deepEqual(paths(websiteLogo), paths(extensionLogo), 'Website vectors differ from extension VKifyLogo')
console.log('PASS official website and extension VKifyLogo path geometry identical')

const manifest = JSON.parse(await fs.readFile(path.join(extension, 'manifest/base.json'), 'utf8'))
const pkg = JSON.parse(await fs.readFile(path.join(extension, 'package.json'), 'utf8'))

async function bundle(relative, format = 'esm', globalName) {
  const result = await build({
    entryPoints: [path.join(extension, relative)], absWorkingDir: extension,
    bundle: true, write: false, platform: 'browser', format,
    ...(globalName ? { globalName } : {}), alias: { '@': path.join(extension, 'src') }, logLevel: 'silent',
  })
  return result.outputFiles[0].text
}
const loadSource = async file => import('data:text/javascript;base64,' + Buffer.from(await bundle(file)).toString('base64'))
const { DEFAULT_SETTINGS } = await loadSource('src/shared/constants/defaults.ts')
const { SETTINGS_SCHEMA, keysForScope, sanitizeSettings } = await loadSource('src/shared/constants/settings-schema.ts')
const { THEMES } = await loadSource('src/shared/theme-presets.ts')
const { shouldEnable } = await loadSource('src/content/core/should-enable.ts')
const bridgeCode = await bundle('src/content/site-bridge.ts', 'iife')
const themeCode = await bundle('src/content/features/appearance/theme/state.ts', 'iife', 'WelcomeThemeRuntime')

const downloads = ['video_download', 'audio_download', 'clip_download', 'photo_download', 'story_download', 'voice_download', 'video_message_download']
const adKeys = ['block_left_ads', 'block_feed_ads_api']
const tracker = 'block_trackers'
const toggles = [...downloads, ...adKeys, tracker]
const ids = ['mocha', 'nord', 'dracula', 'tokyo-night', 'gruvbox', 'github-dark']
const expectedThemes = ids.map(id => {
  const real = THEMES.find(theme => theme.id === id)
  const site = themes.find(theme => theme.id === id)
  assert.ok(real && site, 'Missing preset: ' + id)
  return { name: real.name, patch: { custom_theme_id: id, custom_theme: real.color, custom_accent: real.accent }, site }
})
let passed = 0
const check = (name, value, expected = true) => { assert.deepEqual(value, expected, name); passed++; console.log('PASS', name) }
console.log('EXTENSION SOURCE', pkg.version, 'MANIFEST', manifest.version)

check('package and manifest version agree', pkg.version, manifest.version)
check('site bridge registered on official origin', manifest.content_scripts.some(entry => entry.matches.includes('https://vkify.ru/*') && entry.js.includes('site-bridge.js')))
check('storage, downloads and scripting permissions declared', ['storage', 'downloads', 'scripting'].every(key => manifest.permissions.includes(key)))
for (const key of toggles) {
  const expectedDefault = !downloads.includes(key)
  check(key + ' schema/default/read/write/enable contract', {
    type: SETTINGS_SCHEMA[key]?.type,
    default: DEFAULT_SETTINGS[key],
    expose: keysForScope('siteExpose').includes(key),
    on: sanitizeSettings({ [key]: true }, 'siteWrite')[key],
    off: sanitizeSettings({ [key]: false }, 'siteWrite')[key],
    enableTrue: shouldEnable(true),
    enableFalse: shouldEnable(false),
  }, { type: 'boolean', default: expectedDefault, expose: true, on: true, off: false, enableTrue: true, enableFalse: false })
}
for (const { name, patch, site } of expectedThemes) {
  check(name + ' matches authoritative theme palette', {
    custom_theme_id: site.config.custom_theme_id,
    custom_theme: site.config.custom_theme,
    custom_accent: site.config.custom_accent,
  }, patch)
  check(name + ' actual sanitizer accepts preset patch', sanitizeSettings(patch, 'siteWrite'), patch)
}

const initial = {
  ...Object.fromEntries(toggles.map(key => [key, DEFAULT_SETTINGS[key]])),
  custom_theme_id: '', custom_theme: '', custom_accent: '',
  // Unrelated existing preferences must survive Welcome controls.
  block_opacity: 0.42, glass_blur: 14, block_feed_ads_dom: true,
  block_music_ads: false, video_card_frames: true, video_card_frame_position: 'middle',
}
const origin = 'http://127.0.0.1:49197'
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' }
const browser = await puppeteer.launch({
  headless: true,
  ...(process.env.VKIFY_TEST_CHROME ? { executablePath: process.env.VKIFY_TEST_CHROME } : {}),
  args: ['--disable-background-networking', '--disable-sync', '--no-first-run', '--disable-extensions', '--host-resolver-rules=MAP * ~NOTFOUND'],
})
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const sections = { themes: 'main section:nth-of-type(1)', downloads: 'main section:nth-of-type(2)', quick: 'main section:nth-of-type(3)' }
const status = section => sections[section] + ' [data-save-state]'
const labels = {
  video_download: 'Videos', audio_download: 'Music', clip_download: 'Clips',
  photo_download: 'Photos', story_download: 'Stories', voice_download: 'Voice messages', video_message_download: 'Round video messages', block_trackers: 'Tracker blocking',
}

try {
  const context = await browser.createBrowserContext()
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await page.evaluateOnNewDocument((initial, version) => {
    localStorage.setItem('vkify-lang', 'en')
    localStorage.setItem('vkify-theme', 'dark')
    const fixture = window.__realBridgeFixture = {
      data: { ...initial }, writes: [], reloads: [], acks: [], rejectNext: false, gets: [],
    }
    const chromeStub = {
      storage: { local: {
        async get(keys) {
          fixture.gets.push([...keys])
          return Object.fromEntries(keys.filter(k => Object.hasOwn(fixture.data, k)).map(k => [k, fixture.data[k]]))
        },
        async set(patch) {
          if (fixture.rejectNext) {
            fixture.rejectNext = false
            throw new Error('Synthetic storage rejection')
          }
          fixture.writes.push({ ...patch })
          Object.assign(fixture.data, patch)
        },
      } },
      runtime: {
        getManifest: () => ({ version }),
        async sendMessage(message) { fixture.reloads.push(message.type); return { success: true } },
      },
    }
    // This is a new web-only test profile, never an installed browser extension.
    Object.assign(window.chrome || (window.chrome = {}), chromeStub)
    window.addEventListener('message', event => {
      if (event.source !== window || event.origin !== location.origin) return
      if (event.data?.type === 'VKIFY_SETTINGS_SAVED' || event.data?.type === 'VKIFY_SETTINGS_ERROR') {
        fixture.acks.push(event.data)
      }
    })
  }, initial, manifest.version)
  await page.evaluateOnNewDocument(bridgeCode)
  await page.evaluateOnNewDocument(themeCode)
  await page.setRequestInterception(true)
  page.on('request', async request => {
    try {
      const url = new URL(request.url())
      if (url.protocol === 'data:') return request.continue()
      if (url.origin !== origin || request.method() !== 'GET' || ['media', 'websocket'].includes(request.resourceType())) return request.abort()
      let file = path.resolve(buildDir, '.' + decodeURIComponent(url.pathname))
      if (file !== buildDir && !file.startsWith(buildDir + path.sep)) return request.abort()
      if (request.isNavigationRequest() && !path.extname(url.pathname)) file = path.join(buildDir, 'index.html')
      await request.respond({ contentType: mime[path.extname(file)] || 'application/octet-stream', body: await fs.readFile(file) })
    } catch { if (!request.isInterceptResolutionHandled()) await request.abort().catch(() => {}) }
  })
  await page.goto(origin + '/welcome', { waitUntil: 'networkidle2' })
  await page.waitForSelector('main [data-connection="ready"]')
  check('Welcome detects actual source bridge version', (await page.$eval('main [data-connection]', e => e.innerText)).includes(manifest.version))
  check('bridge GET uses official siteExpose allowlist', await page.evaluate(keys => window.__realBridgeFixture.gets.every(actual => actual.length === keys.length && actual.every((key, i) => key === keys[i])), keysForScope('siteExpose')))
  check('only ten labelled Welcome switches', (await page.$$('main button[role="switch"]')).length, 10)

  async function snapshot() {
    return page.evaluate(() => JSON.parse(JSON.stringify(window.__realBridgeFixture)))
  }
  async function click(selector) {
    const target = await page.$(selector)
    assert.ok(target, 'Missing control ' + selector)
    await target.evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await sleep(100)
    await target.click()
  }
  async function save(label, section, selector, expectedPatch) {
    const before = await snapshot()
    await click(selector)
    await page.waitForFunction(count => window.__realBridgeFixture.acks.length > count, { timeout: 5000 }, before.acks.length)
    await page.waitForSelector(status(section) + '[data-save-state="saved"]', { timeout: 5000 })
    const after = await snapshot()
    const ack = after.acks.at(-1)
    check(label + ' actual storage patch and correlated ACK', {
      writes: after.writes.slice(before.writes.length), ack: ack.settings,
      hasRequestId: typeof ack.requestId === 'string' && ack.requestId.length > 0,
      type: ack.type, reloads: after.reloads.slice(before.reloads.length),
      stored: Object.fromEntries(Object.keys(expectedPatch).map(k => [k, after.data[k]])),
    }, { writes: [expectedPatch], ack: expectedPatch, hasRequestId: true, type: 'VKIFY_SETTINGS_SAVED', reloads: ['RELOAD_FEATURES'], stored: expectedPatch })
    return after
  }

  for (let i = 0; i < expectedThemes.length; i++) {
    const { name, patch } = expectedThemes[i]
    const buttons = sections.themes + ' button[aria-pressed]'
    const pick = (await page.$$(buttons))[i]
    await pick.evaluate(e => e.setAttribute('data-audit-target', 'preset'))
    const after = await save(name, 'themes', buttons + '[data-audit-target="preset"]', patch)
    await page.$eval(buttons + '[data-audit-target="preset"]', e => e.removeAttribute('data-audit-target'))
    check(name + ' retains existing opacity and blur', { opacity: after.data.block_opacity, blur: after.data.glass_blur }, { opacity: 0.42, blur: 14 })
    const actualTheme = await page.evaluate(() => {
      const node = document.createElement('div')
      window.WelcomeThemeRuntime.applyThemeColorState(window.__realBridgeFixture.data, node)
      return { theme: node.getAttribute('data-vkify-theme'), accent: node.getAttribute('data-vkify-accent'),
        glass: node.getAttribute('data-vkify-glass'), opacity: node.style.getPropertyValue('--vkify-block-opacity'),
        hasColour: !!node.style.getPropertyValue('--vkify-n00-solid') && !!node.style.getPropertyValue('--vkify-accent') }
    })
    check(name + ' actual theme-state computes CSS on synthetic DOM', actualTheme, { theme: 'true', accent: 'true', glass: 'true', opacity: '0.42', hasColour: true })
  }

  for (const key of downloads) {
    const selector = sections.downloads + ' button[aria-label="' + labels[key] + '"]'
    for (const enabled of [true, false]) {
      await save(key + ' ' + enabled, 'downloads', selector, { [key]: enabled })
      check(key + ' UI confirms ' + enabled, await page.$eval(selector, button => button.getAttribute('aria-checked')), String(enabled))
    }
  }
  for (const enabled of [true, false]) {
    const selector = sections.downloads + ' button[aria-label="Enable all seven"]'
    await save('all seven ' + enabled, 'downloads', selector, Object.fromEntries(downloads.map(key => [key, enabled])))
    check('all seven confirmed group state ' + enabled, await page.$$eval(sections.downloads + ' button[role="switch"]', (els, value) => els.every(e => e.getAttribute('aria-checked') === String(value)), enabled))
  }
  for (const enabled of [false, true]) {
    await save('primary API filters ' + enabled, 'quick', sections.quick + ' button[aria-label="Primary ad blocking"]', Object.fromEntries(adKeys.map(key => [key, enabled])))
    await save('trackers ' + enabled, 'quick', sections.quick + ' button[aria-label="Tracker blocking"]', { [tracker]: enabled })
  }

  const beforeVoice = await snapshot()
  await page.evaluate(() => { window.__realBridgeFixture.rejectNext = true })
  await click(sections.downloads + ' button[aria-label="Voice messages"]')
  await page.waitForSelector(status('downloads') + '[data-save-state="error"]')
  const rejectedVoice = await snapshot()
  check('voice storage rejection produces ERROR with no write/reload', {
    type: rejectedVoice.acks.at(-1).type, writes: rejectedVoice.writes.length, reloads: rejectedVoice.reloads.length, voice: rejectedVoice.data.voice_download,
  }, { type: 'VKIFY_SETTINGS_ERROR', writes: beforeVoice.writes.length, reloads: beforeVoice.reloads.length, voice: false })
  await save('voice retry actual bridge', 'downloads', status('downloads') + ' + button', { voice_download: true })
  const before = await snapshot()
  await page.evaluate(() => { window.__realBridgeFixture.rejectNext = true })
  await click(sections.quick + ' button[aria-label="Tracker blocking"]')
  await page.waitForSelector(status('quick') + '[data-save-state="error"]')
  const rejected = await snapshot()
  check('actual bridge storage rejection produces ERROR, no write/reload', {
    type: rejected.acks.at(-1).type, writes: rejected.writes.length, reloads: rejected.reloads.length, tracker: rejected.data.block_trackers,
  }, { type: 'VKIFY_SETTINGS_ERROR', writes: before.writes.length, reloads: before.reloads.length, tracker: before.data.block_trackers })
  await save('retry actual bridge', 'quick', status('quick') + ' + button', { [tracker]: false })
  const final = await snapshot()
  check('unrelated protection/download/group settings unchanged', {
    opacity: final.data.block_opacity, blur: final.data.glass_blur, dom: final.data.block_feed_ads_dom,
    musicAds: final.data.block_music_ads, videoFrames: final.data.video_card_frames, framePosition: final.data.video_card_frame_position, compact: Object.hasOwn(final.data, 'compact_spacing'),
  }, { opacity: 0.42, blur: 14, dom: true, musicAds: false, videoFrames: true, framePosition: 'middle', compact: false })
  check('no page runtime errors', errors, [])
  await context.close()
  console.log('ACTUAL SOURCE BRIDGE / THEME FIXTURE PASSED:', passed)
} finally {
  await browser.close()
}
