#!/usr/bin/env node
/**
 * Browser regression tests for /welcome using an isolated, mocked site bridge.
 * Run: npm run test:welcome -- <Vite client build directory>
 * Optional: VKIFY_TEST_CHROME=<existing executable>
 *           VKIFY_TEST_SCREENSHOTS=<directory for local screenshots>
 * No real extension, account, remote origin or personal browser profile is used.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import puppeteer from 'puppeteer'
import { themes } from '../src/data/themes.js'

const buildDir = path.resolve(process.argv[2] || 'dist')
await fs.access(path.join(buildDir, 'index.html'))
const screenshotDir = process.env.VKIFY_TEST_SCREENSHOTS
if (screenshotDir) await fs.mkdir(screenshotDir, { recursive: true })
const browser = await puppeteer.launch({
  headless: true,
  ...(process.env.VKIFY_TEST_CHROME ? { executablePath: process.env.VKIFY_TEST_CHROME } : {}),
  args: ['--disable-background-networking', '--disable-sync', '--no-first-run', '--disable-extensions', '--host-resolver-rules=MAP * ~NOTFOUND'],
})
const origin = 'http://127.0.0.1:49197'
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' }
const logoSource = await fs.readFile(new URL('../src/components/common/Logo.jsx', import.meta.url), 'utf8')
const logoPaths = [...logoSource.matchAll(/<path\s+d="([^"]+)"/g)].map(match => match[1])
assert.equal(logoPaths.length, 2)
const featured = ['mocha', 'nord', 'dracula', 'tokyo-night', 'gruvbox', 'github-dark'].map(id => {
  const theme = themes.find(item => item.id === id)
  assert.ok(theme, 'Missing catalogue theme: ' + id)
  // The actual popup applies only identity and colours for a normal preset.
  const { custom_theme_id, custom_theme, custom_accent } = theme.config
  return { ...theme, config: { custom_theme_id, custom_theme, custom_accent } }
})
const themeSection = 'main section:nth-of-type(1)'
const downloadsSection = 'main section:nth-of-type(2)'
const quickSection = 'main section:nth-of-type(3)'
const buttons = themeSection + ' button[aria-pressed]'
const state = section => section + ' [data-save-state]'
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
let passed = 0
const observedWrites = new WeakMap()

function check(name, actual, expected = true) {
  assert.deepEqual(actual, expected, name)
  passed++
  console.log('PASS', name)
}

async function newPage({ width = 1440, height = 900, lang = 'ru', theme = 'dark', autoReady = true, reduced = false } = {}) {
  const context = await browser.createBrowserContext()
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: width <= 390, hasTouch: width <= 390 })
  if (width <= 390) await page.setUserAgent('Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Mobile Safari/537.36')
  if (reduced) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await page.evaluateOnNewDocument((lang, theme, autoReady) => {
    if (window !== window.top) return
    localStorage.setItem('vkify-lang', lang)
    localStorage.setItem('vkify-theme', theme)
    const mock = window.__welcomeMock = { ready: autoReady, requests: [], gets: 0, settings: {} }
    window.addEventListener('message', event => {
      if (event.source !== window || event.origin !== location.origin) return
      if (event.data?.type === 'VKIFY_GET_SETTINGS') {
        mock.gets++
        if (mock.ready) setTimeout(() => window.postMessage({ type: 'VKIFY_EXTENSION_READY', version: '2.3.1', settings: mock.settings }, location.origin), 50)
      }
      if (event.data?.type === 'VKIFY_SAVE_SETTINGS') mock.requests.push(event.data)
    })
  }, lang, theme, autoReady)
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
    } catch {
      if (!request.isInterceptResolutionHandled()) await request.abort().catch(() => {})
    }
  })
  await page.goto(origin + '/welcome', { waitUntil: 'networkidle2' })
  await page.waitForSelector(buttons)
  return { page, context, errors }
}

async function waitConnection(page, value) {
  await page.waitForSelector('main [data-connection="' + value + '"]')
}
async function waitState(page, section, value, timeout = 5000) {
  await page.waitForSelector(state(section) + '[data-save-state="' + value + '"]', { timeout, visible: value !== 'idle' })
  if (value === 'saving') {
    const count = (observedWrites.get(page) || 0) + 1
    await page.waitForFunction(count => window.__welcomeMock.requests.length >= count, { timeout: 5000 }, count)
    observedWrites.set(page, count)
  }
}
async function status(page, section = themeSection) {
  return page.$eval(state(section), e => ({ phase: e.dataset.saveState, text: e.innerText }))
}
async function requestList(page) {
  return page.evaluate(() => window.__welcomeMock.requests)
}
async function lastRequest(page) {
  const requests = await requestList(page)
  return requests[requests.length - 1]
}
async function send(page, request, outcome = 'saved', { legacy = false, settings = request.settings } = {}) {
  await page.evaluate(({ request, outcome, legacy, settings }) => {
    if (outcome === 'saved') Object.assign(window.__welcomeMock.settings, settings)
    const data = { type: 'VKIFY_SETTINGS_' + (outcome === 'saved' ? 'SAVED' : 'ERROR'), ...(outcome === 'saved' ? { settings } : {}) }
    if (!legacy) data.requestId = request.requestId
    window.postMessage(data, location.origin)
  }, { request, outcome, legacy, settings })
}
async function clickElement(page, element, key) {
  await element.evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await sleep(120)
  if (key) { await element.focus(); await page.keyboard.press(key) }
  else await element.click()
}
async function clickTheme(page, index, key) {
  await clickElement(page, (await page.$$(buttons))[index], key)
}
async function selectedTheme(page) {
  return page.$eval(buttons + '[aria-pressed="true"]', e => e.innerText.trim())
}
async function clickFeedbackAction(page, section, key) {
  const button = await page.$(state(section) + ' + button')
  assert.ok(button, 'Missing feedback action')
  await clickElement(page, button, key)
}
async function shot(page, name, section, fullPage = false) {
  if (!screenshotDir) return
  if (section) {
    await page.$eval(section, e => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await sleep(350)
  } else {
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await sleep(350)
  }
  await page.screenshot({ path: path.join(screenshotDir, name + '.png'), fullPage })
}

try {
  // All six actual theme configurations, a delayed ACK, and concurrent click guards.
  {
    const { page, context, errors } = await newPage()
    try {
      await waitConnection(page, 'ready')
      check('all six catalogue themes', await page.$$eval(buttons, elements => Array.from(elements).map(e => e.innerText.trim())), featured.map(t => t.name))
      const names = await page.$$eval('main button[role="switch"]', elements => Array.from(elements).map(e => e.getAttribute('aria-label')))
      check('ten named switches, exactly the two approved additions', names.length === 10 && names.every(Boolean) && names.includes('Голосовые сообщения') && names.includes('Видеокружки') && names.includes('Включить все семь') && !names.includes('Компактный режим'))
      check('no writes on load', (await requestList(page)).length, 0)
      await page.waitForSelector('[data-welcome-mark] svg')
      check('actual official vector geometry', await page.$eval('[data-welcome-mark] svg', svg => ({
        viewBox: svg.getAttribute('viewBox'), paths: [...svg.querySelectorAll('path')].map(path => path.getAttribute('d')),
        gradients: svg.querySelectorAll('linearGradient,radialGradient,filter,mask').length,
      })), { viewBox: '0 0 231 148', paths: logoPaths, gradients: 0 })
      check('logo has no decorative backing layers, extra images, shadow or filter', await page.$eval('[data-welcome-mark]', mark => {
        const svg = mark.querySelector('svg')
        return [mark, svg, mark.closest('.welcome-hero')].every(e => {
          const s = getComputedStyle(e)
          return s.boxShadow === 'none' && s.filter === 'none' && s.backgroundImage === 'none'
        }) && mark.children.length === 1 && getComputedStyle(mark).backgroundColor === 'rgba(0, 0, 0, 0)'
          && getComputedStyle(svg).backgroundColor === 'rgba(0, 0, 0, 0)' && mark.closest('.welcome-hero').querySelectorAll('img').length === 0
      }))
      await shot(page, 'welcome-flat-desktop', null)
      await shot(page, 'welcome-flat-desktop-full', null, true)
      await shot(page, 'welcome-seven-desktop-settings', downloadsSection)
      check('desktop media labels share baseline despite variable descriptions', await page.$$eval(downloadsSection + ' [data-download-key] p:first-child', labels => {
        const tops = labels.map(e => e.getBoundingClientRect().top)
        return labels.length === 7 && Math.max(...tops.slice(0,5)) - Math.min(...tops.slice(0,5)) < 1 && Math.abs(tops[5] - tops[6]) < 1 && tops[5] > tops[0]
      }))
      check('Welcome and footer use one continuous surface', await page.evaluate(() => {
        const canvas = document.querySelector('.welcome-canvas')
        const footer = canvas?.querySelector('footer')
        const main = canvas?.querySelector('main > div')
        return !!footer && !!main && getComputedStyle(footer).backgroundImage === 'none'
          && getComputedStyle(main).backgroundImage === 'none' && getComputedStyle(footer).borderTopWidth === '0px'
      }))

      for (let i = 0; i < featured.length; i++) {
        const before = (await requestList(page)).length
        await clickTheme(page, i, i === 0 ? 'Space' : undefined)
        await waitState(page, themeSection, 'saving')
        check('selected preset ' + featured[i].id, await selectedTheme(page), featured[i].name)
        check('actual payload ' + featured[i].id, (await lastRequest(page)).settings, featured[i].config)
        if (i === 0) {
          await page.evaluate(selector => {
            document.querySelectorAll(selector)[0].click()
            document.querySelectorAll(selector)[1].click()
            document.querySelector('main button[role="switch"]').click()
          }, buttons)
          await sleep(400)
          check('rapid clicks and switch are blocked during save', (await requestList(page)).length, before + 1)
          check('no success before ACK', (await status(page)).phase, 'saving')
          await send(page, { requestId: 'unrelated-id', settings: { ...featured[1].config, block_trackers: false } })
          await sleep(200)
          check('unrelated request ID cannot confirm selection', (await status(page)).phase, 'saving')
          check('unrelated ACK cannot mutate a switch', await page.$eval(quickSection + ' button[aria-label="Блокировка трекеров"]', e => e.getAttribute('aria-checked')), 'true')
        }
        await send(page, await lastRequest(page))
        await waitState(page, themeSection, 'saved')
        check('ACK confirms ' + featured[i].id, (await status(page)).text.includes(featured[i].name))
        if (i === 0) check('keyboard focus retained after ACK', await page.$eval(buttons + '[aria-pressed="true"]', e => document.activeElement === e))
      }

      // Explicit failure, retry with the exact selected config, and late ACK.
      await clickTheme(page, 2)
      await waitState(page, themeSection, 'saving')
      const failed = await lastRequest(page)
      await send(page, failed, 'error')
      await waitState(page, themeSection, 'error')
      check('error never becomes success', (await status(page)).phase, 'error')
      check('failed selection stays visible', await selectedTheme(page), featured[2].name)
      await clickFeedbackAction(page, themeSection, 'Enter')
      await waitState(page, themeSection, 'saving')
      check('retry keyboard focus stays in live response', await page.$eval(state(themeSection), e => document.activeElement === e))
      const retried = await lastRequest(page)
      check('retry has new request ID', retried.requestId !== failed.requestId)
      check('retry uses same config', retried.settings, failed.settings)
      await send(page, failed)
      await sleep(250)
      check('late failed-request ACK ignored', (await status(page)).phase, 'saving')
      await send(page, retried)
      await waitState(page, themeSection, 'saved')
      check('retry ACK succeeds', (await status(page)).text.includes(featured[2].name))
      await shot(page, 'welcome-desktop-ack', themeSection)

      // An absent setting is displayed checked by default. Clicking must send
      // false, not invert undefined. Switches remain confirmation-based.
      const tracker = await page.$(quickSection + ' button[aria-label="Блокировка трекеров"]')
      check('tracker default checked', await tracker.evaluate(e => e.getAttribute('aria-checked')), 'true')
      await clickElement(page, tracker, 'Space')
      await waitState(page, quickSection, 'saving')
      const toggleFailed = await lastRequest(page)
      check('tracker requests visible inverse', toggleFailed.settings, { block_trackers: false })
      check('tracker remains checked before ACK', await tracker.evaluate(e => e.getAttribute('aria-checked')), 'true')
      await send(page, toggleFailed, 'error')
      await waitState(page, quickSection, 'error')
      check('failed tracker unchanged', await tracker.evaluate(e => e.getAttribute('aria-checked')), 'true')
      await clickFeedbackAction(page, quickSection)
      await waitState(page, quickSection, 'saving')
      const toggleRetried = await lastRequest(page)
      check('switch retry retains intended value', toggleRetried.settings, toggleFailed.settings)
      await send(page, toggleRetried)
      await waitState(page, quickSection, 'saved')
      check('tracker changes after actual ACK', await tracker.evaluate(e => e.getAttribute('aria-checked')), 'false')

      // A newer opposite value cannot be overwritten by a duplicate prior ACK.
      await clickElement(page, tracker)
      await waitState(page, quickSection, 'saving')
      await send(page, await lastRequest(page))
      await waitState(page, quickSection, 'saved')
      await send(page, toggleRetried)
      await sleep(170)
      check('duplicate prior ACK cannot revert tracker', await tracker.evaluate(e => e.getAttribute('aria-checked')), 'true')

      const all = await page.$(downloadsSection + ' button[role="switch"]')
      await clickElement(page, all)
      await waitState(page, downloadsSection, 'saving')
      const group = await lastRequest(page)
      const seven = { video_download: true, audio_download: true, clip_download: true, photo_download: true, story_download: true, voice_download: true, video_message_download: true }
      check('explicit group submits exactly seven booleans', group.settings, seven)
      const { voice_download, video_message_download, ...acceptedFive } = seven
      await send(page, group, 'saved', { settings: acceptedFive })
      await waitState(page, downloadsSection, 'error')
      check('correlated partial ACK never confirms all seven', await all.evaluate(e => e.getAttribute('aria-checked')), 'false')
      check('partial ACK reflects only the five actually saved', await page.$$eval(downloadsSection + ' [data-download-key] button', els => els.map(e => e.getAttribute('aria-checked'))), ['true','true','true','true','true','false','false'])
      await clickFeedbackAction(page, downloadsSection, 'Space')
      await waitState(page, downloadsSection, 'saving')
      const groupRetry = await lastRequest(page)
      check('group retry resubmits exactly seven', groupRetry.settings, seven)
      await send(page, group)
      await sleep(180)
      check('late partial-group ACK cannot confirm retry', (await status(page, downloadsSection)).phase, 'saving')
      await send(page, groupRetry)
      await waitState(page, downloadsSection, 'saved')
      check('all download switches show confirmed values', await page.$$eval(downloadsSection + ' button[role="switch"]', els => Array.from(els).every(e => e.getAttribute('aria-checked') === 'true')))
      for (const key of ['voice_download', 'video_message_download']) {
        const control = await page.$('[data-download-key="' + key + '"] button')
        await clickElement(page, control, 'Space')
        await waitState(page, downloadsSection, 'saving')
        const request = await lastRequest(page)
        check(key + ' submits only its own boolean', request.settings, { [key]: false })
        check(key + ' waits for confirmation', await control.evaluate(e => e.getAttribute('aria-checked')), 'true')
        await send(page, request, 'error')
        await waitState(page, downloadsSection, 'error')
        check(key + ' error leaves actual value intact', await control.evaluate(e => e.getAttribute('aria-checked')), 'true')
        await clickFeedbackAction(page, downloadsSection)
        await waitState(page, downloadsSection, 'saving')
        check(key + ' retry retains selected value', (await lastRequest(page)).settings, { [key]: false })
        await send(page, await lastRequest(page))
        await waitState(page, downloadsSection, 'saved')
        check(key + ' changes after ACK', await control.evaluate(e => e.getAttribute('aria-checked')), 'false')
      }
      const ad = await page.$(quickSection + ' button[aria-label="Основная блокировка рекламы"]')
      await clickElement(page, ad)
      await waitState(page, quickSection, 'saving')
      check('ad protection changes both existing keys', (await lastRequest(page)).settings, { block_left_ads: false, block_feed_ads_api: false })
      await send(page, await lastRequest(page))
      await waitState(page, quickSection, 'saved')
      check('no desktop runtime errors', errors, [])
    } finally { await context.close() }
  }

  // Real 15-second bridge timeout; keep the choice and ignore its late ACK.
  {
    const { page, context, errors } = await newPage({ width: 390, height: 844, lang: 'ru', theme: 'dark', reduced: true })
    try {
      await waitConnection(page, 'ready')
      await page.waitForSelector('[data-welcome-mark] svg')
      await shot(page, 'welcome-flat-mobile', null)
      await shot(page, 'welcome-flat-mobile-full', null, true)
      await shot(page, 'welcome-seven-mobile-settings', '[data-download-key="voice_download"]')
      await clickTheme(page, 1)
      await waitState(page, themeSection, 'saving')
      const expired = await lastRequest(page)
      await waitState(page, themeSection, 'error', 17000)
      check('real timeout shows error', (await status(page)).phase, 'error')
      check('timeout retains Nord selection', await selectedTheme(page), featured[1].name)
      await shot(page, 'welcome-mobile-timeout', themeSection)
      await clickFeedbackAction(page, themeSection)
      await waitState(page, themeSection, 'saving')
      const retry = await lastRequest(page)
      await send(page, expired)
      await sleep(250)
      check('late timed-out ACK not accepted for retry', (await status(page)).phase, 'saving')
      await send(page, retry)
      await waitState(page, themeSection, 'saved')
      check('actual retry ACK accepted', (await status(page)).text.includes(featured[1].name))
      const voice = await page.$('[data-download-key="voice_download"] button')
      await clickElement(page, voice)
      await waitState(page, downloadsSection, 'saving')
      const voiceExpired = await lastRequest(page)
      check('voice timeout uses only its setting', voiceExpired.settings, { voice_download: true })
      await waitState(page, downloadsSection, 'error', 17000)
      check('voice timeout preserves off state', await voice.evaluate(e => e.getAttribute('aria-checked')), 'false')
      await clickFeedbackAction(page, downloadsSection)
      await waitState(page, downloadsSection, 'saving')
      const voiceRetry = await lastRequest(page)
      await send(page, voiceExpired)
      await sleep(250)
      check('late voice ACK cannot resolve the new request', (await status(page, downloadsSection)).phase, 'saving')
      await send(page, voiceRetry)
      await waitState(page, downloadsSection, 'saved')
      check('voice retry confirmed on', await voice.evaluate(e => e.getAttribute('aria-checked')), 'true')
      check('no mobile runtime errors', errors, [])
    } finally { await context.close() }
  }

  // No extension, local selection, recheck, and explicit apply.
  {
    const { page, context, errors } = await newPage({ width: 390, height: 844, lang: 'en', theme: 'light', autoReady: false, reduced: true })
    try {
      await waitConnection(page, 'detecting')
      check('controls disabled during detection', await page.$$eval('main button[role="switch"]', els => Array.from(els).every(e => e.getAttribute('aria-disabled') === 'true')))
      await clickTheme(page, 0)
      check('no write while detecting', (await requestList(page)).length, 0)
      await waitConnection(page, 'not-installed')
      check('no-extension theme is honest preview', (await status(page)).phase, 'not-installed')
      await clickTheme(page, 4)
      check('no-extension choice retained without write', await selectedTheme(page), featured[4].name)
      check('no writes without extension', (await requestList(page)).length, 0)
      await page.evaluate(() => document.querySelector('main button[role="switch"]').click())
      check('disconnected switch sends nothing', (await requestList(page)).length, 0)
      await shot(page, 'welcome-mobile-uninstalled', null)
      const recheck = await page.evaluateHandle(() => [...document.querySelectorAll('main button')].find(e => e.innerText.trim() === 'Check again'))
      const recheckButton = recheck.asElement()
      assert.ok(recheckButton)
      await page.evaluate(() => { window.__welcomeMock.ready = true })
      await clickElement(page, recheckButton)
      await waitConnection(page, 'ready')
      check('late connection keeps selection', await selectedTheme(page), featured[4].name)
      check('late connection does not auto-write', (await requestList(page)).length, 0)
      await waitState(page, themeSection, 'selected')
      await clickFeedbackAction(page, themeSection)
      await waitState(page, themeSection, 'saving')
      check('explicit apply sends chosen preset', (await lastRequest(page)).settings, featured[4].config)
      await send(page, await lastRequest(page))
      await waitState(page, themeSection, 'saved')
      check('English ACK text is honest', (await status(page)).text, 'Theme “Gruvbox” saved to VKify.')
      check('no disconnected runtime errors', errors, [])
    } finally { await context.close() }
  }

  // Older bridges without an ID can only confirm the requested values.
  {
    const { page, context, errors } = await newPage({ width: 820, height: 900, theme: 'light', lang: 'en', reduced: true })
    try {
      await waitConnection(page, 'ready')
      await clickTheme(page, 3, 'Enter')
      await waitState(page, themeSection, 'saving')
      const request = await lastRequest(page)
      await send(page, request, 'saved', { legacy: true, settings: featured[2].config })
      await sleep(200)
      check('legacy unrelated values not acknowledged', (await status(page)).phase, 'saving')
      await send(page, request, 'saved', { legacy: true })
      await waitState(page, themeSection, 'saved')
      check('legacy matching values accepted', (await status(page)).text.includes(featured[3].name))
      check('no legacy runtime errors', errors, [])
    } finally { await context.close() }
  }

  // Width/language/theme matrix, including minimum 44px switches and live regions.
  for (const width of [320, 390, 820, 1440]) {
    await Promise.all(['ru', 'en'].flatMap(lang => ['light', 'dark'].map(async theme => {
      const { page, context, errors } = await newPage({ width, height: 900, lang, theme, reduced: true })
      try {
        await waitConnection(page, 'ready')
        await page.waitForSelector('[data-welcome-mark] svg')
        if(width === 820 && lang === 'en' && theme === 'light') await shot(page, 'welcome-flat-tablet-light', null)
        if(width === 820 && lang === 'en' && theme === 'light') await shot(page, 'welcome-seven-tablet-light-settings', downloadsSection)
        const screen = await page.evaluate(selector => {
          const picks = [...document.querySelectorAll(selector)]
          const switches = [...document.querySelectorAll('main button[role="switch"]')]
          // Compare track with its composited row surface and with its knob.
          const rgb = color => color.match(/[\d.]+/g).map(Number)
          const luminance = color => color.slice(0, 3).map(v => {
            v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
          }).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)
          const contrast = (a, b) => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05)
          const surface = (element) => {
            if (!element) return [255, 255, 255]
            const color = rgb(getComputedStyle(element).backgroundColor)
            const alpha = color[3] ?? 1
            if (alpha >= 1) return color.slice(0, 3)
            return surface(element.parentElement).map((v, i) => v * (1 - alpha) + color[i] * alpha)
          }
          const mark = document.querySelector('[data-welcome-mark]')
          const svg = mark.querySelector('svg')
          const rect = svg.getBoundingClientRect()
          return {
            width: document.documentElement.scrollWidth,
            viewport: innerWidth,
            lang: document.documentElement.lang,
            theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
            themes: picks.length,
            controls: switches.length,
            logo: svg.getAttribute('viewBox') === '0 0 231 148' && svg.querySelectorAll('path').length === 2 && rect.width >= 100 && Math.abs(rect.width / rect.height - 231 / 148) < 0.05,
            flat: [mark, svg, mark.closest('.welcome-hero')].every(e => {
              const s = getComputedStyle(e)
              return s.boxShadow === 'none' && s.filter === 'none' && s.backgroundImage === 'none' && s.perspective === 'none'
            }) && mark.children.length === 1 && getComputedStyle(mark).backgroundColor === 'rgba(0, 0, 0, 0)',
            switchContrast: switches.every(e => {
              const track = e.firstElementChild
              const trackColor = rgb(getComputedStyle(track).backgroundColor)
              const knob = rgb(getComputedStyle(track.firstElementChild).backgroundColor)
              return contrast(trackColor, surface(e)) >= 3 && contrast(trackColor, knob) >= 3
            }),
            steps: document.querySelectorAll('main section ol > li').length,
            reducedTransitions: matchMedia('(prefers-reduced-motion: reduce)').matches && switches.every(e => [e.firstElementChild, e.firstElementChild.firstElementChild].every(part => getComputedStyle(part).transitionDuration.split(',').every(duration => parseFloat(duration) <= (duration.trim().endsWith('ms') ? 0.01 : 0.00001)))),
            links: [...document.querySelectorAll('main section a')].every(e => e.getBoundingClientRect().height >= 44),
            sizes: switches.every(e => { const r = e.getBoundingClientRect(); return r.width >= 44 && r.height >= 44 }),
            labels: switches.every(e => !!e.getAttribute('aria-label')),
            statuses: document.querySelectorAll('main [data-save-state][role="status"][aria-live="polite"]').length,
          }
        }, buttons)
        check('responsive ' + width + ' ' + lang + ' ' + theme, { overflow: screen.width > screen.viewport, lang: screen.lang, theme: screen.theme, themes: screen.themes, controls: screen.controls, logo: screen.logo, flat: screen.flat, switchContrast: screen.switchContrast, steps: screen.steps, reducedTransitions: screen.reducedTransitions, linkTargets44: screen.links, targets44: screen.sizes, labels: screen.labels, statuses: screen.statuses, errors }, { overflow: false, lang, theme, themes: 6, controls: 10, logo: true, flat: true, switchContrast: true, steps: 3, reducedTransitions: true, linkTargets44: true, targets44: true, labels: true, statuses: 3, errors: [] })
      } finally { await context.close() }
    })))
  }
  console.log('WELCOME TESTS PASSED:', passed)
} finally {
  await browser.close()
}
