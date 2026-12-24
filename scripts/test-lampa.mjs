#!/usr/bin/env node
/**
 * Local /lampa gallery and copy regression, against a Vite client build.
 * Run: node scripts/test-lampa.mjs <build directory>
 * Optional VKIFY_TEST_CHROME and VKIFY_TEST_SCREENSHOTS.
 * All remote requests are blocked; no Lampa/VK session or actual extension is used.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import puppeteer from 'puppeteer'

const dir = path.resolve(process.argv[2] || 'dist')
await fs.access(path.join(dir, 'index.html'))
const screenshotDir = process.env.VKIFY_TEST_SCREENSHOTS
if (screenshotDir) await fs.mkdir(screenshotDir, { recursive: true })
const browser = await puppeteer.launch({
  headless: true,
  ...(process.env.VKIFY_TEST_CHROME ? { executablePath: process.env.VKIFY_TEST_CHROME } : {}),
  args: ['--disable-background-networking', '--disable-sync', '--no-first-run', '--disable-extensions', '--host-resolver-rules=MAP * ~NOTFOUND'],
})
const origin = 'http://127.0.0.1:49197'
const mime = { '.html':'text/html; charset=utf-8', '.js':'application/javascript', '.css':'text/css', '.svg':'image/svg+xml', '.png':'image/png', '.webp':'image/webp', '.jpg':'image/jpeg', '.woff2':'font/woff2' }
const gallery = '#lampa-examples'
const figure = gallery + ' figure'
const modal = gallery + ' dialog[open]'
const thumb = i => gallery + ' button[aria-pressed]:nth-child(' + (i + 1) + ')'
const images = ['example-1.webp', 'example-5.webp', 'example-6.webp', 'example-7.webp', 'example-2.webp', 'example-3.png', 'example-4.webp']
let passed = 0

function check(label, actual, expected = true) {
  assert.deepEqual(actual, expected, label)
  passed++
  console.log('PASS', label)
}

async function newPage(width, lang, theme) {
  const height = width >= 820 ? 1100 : 844
  const context = await browser.createBrowserContext()
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: width <= 390, hasTouch: width <= 390 })
  if (width <= 390) await page.setUserAgent('Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Mobile Safari/537.36')
  if (width === 320 || width === 820) await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}])
  await page.evaluateOnNewDocument((lang, theme) => {
    localStorage.setItem('vkify-lang', lang)
    localStorage.setItem('vkify-theme', theme)
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{if(window.__rejectCopy)throw Error('denied');window.__copied=text}},configurable:true})
  }, lang, theme)
  await page.setRequestInterception(true)
  page.on('request', async request => {
    try {
      const url = new URL(request.url())
      if (url.protocol === 'data:') return request.continue()
      if (url.origin !== origin || request.method() !== 'GET') return request.abort()
      let file = path.resolve(dir, '.' + decodeURIComponent(url.pathname))
      if (file !== dir && !file.startsWith(dir + path.sep)) return request.abort()
      if (request.isNavigationRequest() && !path.extname(url.pathname)) file=path.join(dir, 'index.html')
      await request.respond({ contentType:mime[path.extname(file)] || 'application/octet-stream', body:await fs.readFile(file) })
    } catch { if (!request.isInterceptResolutionHandled()) await request.abort().catch(()=>{}) }
  })
  await page.goto(origin + '/lampa', { waitUntil: 'networkidle2' })
  await page.waitForSelector(figure)
  return { page, context, errors }
}

// Scroll to controls (including horizontally scrollable thumbnails), wait
// until the real pointer can hit them, then use an ordinary browser click.
async function click(page, selector) {
  await page.$eval(selector, el=>el.scrollIntoView({block:'center',inline:'center',behavior:'instant'}))
  await page.waitForFunction(selector=>{
    const el=document.querySelector(selector); if(!el)return false
    const r=el.getBoundingClientRect()
    return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  }, {timeout: 5000}, selector)
  await page.click(selector)
}

async function current(page, index, inModal = false) {
  const selector = (inModal ? modal : figure) + ' img'
  const source = '/products/lampa/' + images[index]
  await page.waitForFunction((selector, source)=>{
    const image=document.querySelector(selector)
    return image?.getAttribute('src')===source && image.complete && image.naturalWidth>0
  }, {timeout: 5000}, selector, source)
  return await page.$eval(thumb(index), el=>el.getAttribute('aria-pressed')) === 'true'
}
async function shot(page, filename, section) {
  if (!screenshotDir) return
  if (section) {
    // Finish any smooth anchor animation before taking evidence.
    const offset=page.viewport().width<=390?50:96
    await page.$eval(section, (el,offset)=>{window.scrollTo({top:window.scrollY+el.getBoundingClientRect().top-offset,behavior:'instant'})},offset)
    await page.waitForFunction((section,offset)=>Math.abs(document.querySelector(section).getBoundingClientRect().top-offset)<4,{timeout:5000},section,offset)
  }
  await page.screenshot({path:path.join(screenshotDir,filename)})
}

try {
  for (const width of [320,390,820,1440]) for (const lang of ['ru','en']) for (const theme of ['dark','light']) {
    const { page, context, errors } = await newPage(width, lang, theme)
    const tag = [width, lang, theme].join(' ')
    const en = lang==='en'
    const ui = await page.evaluate(()=>({
      overflow:document.documentElement.scrollWidth>innerWidth,
      lang:document.documentElement.lang,
      dark:document.documentElement.classList.contains('dark'),
      count:document.querySelectorAll('#lampa-examples button[aria-pressed]').length,
      heading:document.querySelector('main h1').innerText,
      copy:document.querySelector('#lampa-install').innerText,
      logo:document.querySelector('main img[src="/products/lampa/logo-icon.svg"]')?.getAttribute('src'),
      words:document.querySelector('main').innerText.trim().split(/\s+/).length
    }))
    check(tag+' correct locale, theme, widths, seven screenshots and Lampa icon',
      [ui.overflow,ui.lang,ui.dark,ui.count,ui.logo], [false,lang,theme==='dark',7,'/products/lampa/logo-icon.svg'])
    check(tag+' direct/proxy installation and catalogue/IP disclosure',
      [ui.copy.includes('Lampa 16+'),ui.copy.includes('https://vkify.ru/plugins/vkify.js'),ui.copy.includes(en?'outgoing IP':'исходящий IP'),ui.copy.includes(en?'VPS':'VPS'),ui.copy.includes(en?'search remains available':'поиск останется доступен')], [true,true,true,true,true])
    console.log('WORDS',tag,ui.words)
    await click(page,'main a[href="#lampa-examples"]')
    await page.waitForFunction(()=>location.hash==='#lampa-examples',{timeout:5000})
    check(tag+' first selected screenshot is image 1',await current(page,0))
    check(tag+' counter starts at 01/07',await page.$eval(figure+' [aria-live] span',el=>el.textContent),'01 / 07')
    if(width===1440 && lang==='ru' && theme==='dark')await shot(page,'lampa-desktop-gallery.png',gallery)
    if(width===390 && lang==='ru' && theme==='dark')await shot(page,'lampa-mobile-gallery.png',gallery)
    await click(page,figure+' figcaption button')
    await page.waitForSelector(modal)
    check(tag+' first enlargement shows screenshot 1',await current(page,0,true))
    await page.keyboard.press('ArrowLeft')
    check(tag+' keyboard Previous wraps to final screenshot',await current(page,6,true))
    await page.keyboard.press('ArrowRight')
    check(tag+' keyboard Next wraps to first screenshot',await current(page,0,true))
    await page.keyboard.press('Escape')
    await page.waitForSelector(modal,{hidden:true})
    check(tag+' Escape closes and restores first selection',await current(page,0))

    if ((width===390 && lang==='ru' && theme==='dark') || (width===1440 && lang==='en' && theme==='light')) {
      // Verify pointer controls, all thumbnails and actual reopening after
      // deliberate selection. The fix must not reset a chosen screenshot.
      const prev = figure+' button[aria-label="'+(en?'Previous screenshot':'Предыдущий снимок')+'"]'
      const next = figure+' button[aria-label="'+(en?'Next screenshot':'Следующий снимок')+'"]'
      await click(page,prev)
      check(tag+' figure Previous wraps',await current(page,6))
      await click(page,next)
      check(tag+' figure Next wraps',await current(page,0))
      for(const i of [1,2,3,4,5,6,0]){
        await click(page,thumb(i))
        check(tag+' thumbnail selects image '+(i+1),await current(page,i))
      }
      await click(page,thumb(3))
      await click(page,figure+' figcaption button')
      check(tag+' modal opens selected fourth image',await current(page,3,true))
      const zoom=modal+' button[aria-label="'+(en?'Toggle zoom':'Изменить масштаб')+'"]'
      await click(page,zoom)
      check(tag+' zoom unchanged',await page.$eval(modal+' img',el=>el.classList.contains('cursor-zoom-out')))
      await page.keyboard.press('ArrowRight')
      check(tag+' arrow selects next and resets zoom',await current(page,4,true))
      check(tag+' zoom reset',await page.$eval(modal+' img',el=>el.classList.contains('cursor-zoom-in')))
      await click(page,modal+' button[aria-label="'+(en?'Close':'Закрыть')+'"]')
      await page.waitForSelector(modal,{hidden:true})
      await click(page,figure+' figcaption button')
      check(tag+' reopening preserves last selected fifth image',await current(page,4,true))
      await page.keyboard.press('Escape')
      await page.waitForSelector(modal,{hidden:true})
      await click(page,'#lampa-install button')
      check(tag+' exact plugin URL copied (mock clipboard)',await page.evaluate(()=>window.__copied),'https://vkify.ru/plugins/vkify.js')
      await page.waitForFunction(en=>document.querySelector('#lampa-install [role=status]').textContent===(en?'Copied':'Скопировано'),{},en)
      await page.evaluate(()=>window.__rejectCopy=true)
      await click(page,'#lampa-install button')
      await page.waitForFunction(en=>document.querySelector('#lampa-install [role=status]').textContent===(en?'Copy the link manually':'Скопируйте ссылку вручную'),{},en)
      check(tag+' clipboard denial still offers manual copy',true)
      await click(page,'#lampa-install a[href="/docs/lampa"]')
      await page.waitForFunction(()=>location.pathname==='/docs/lampa',{timeout:5000})
      check(tag+' documentation opened',true)
      await page.goBack({waitUntil:'networkidle2'})
      await page.waitForSelector(figure)
      // Back restores the installation scroll position, so the lazy
      // screenshot might not have loaded yet. Bring it into view.
      await page.$eval(figure,el=>el.scrollIntoView({block:'center',behavior:'instant'}))
      check(tag+' remounted page starts from screenshot 1',await current(page,0))
    }
    if(width===820 && lang==='en' && theme==='light')await shot(page,'lampa-tablet-install.png','#lampa-install')
    check(tag+' no uncaught application errors',errors,[])
    await context.close()
  }
  console.log('Lampa browser checks:',passed)
} finally { await browser.close() }
