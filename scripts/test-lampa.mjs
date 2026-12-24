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
    // Observe real scroll calls; do not mock scroll positions or animation.
    window.__thumbnailScrolls = []
    const scrollTo = Element.prototype.scrollTo
    Element.prototype.scrollTo = function(...args) {
      if (this.closest('#lampa-examples') && this.querySelector(':scope > button[aria-pressed]')) {
        window.__thumbnailScrolls.push(args[0]?.behavior)
      }
      return scrollTo.apply(this,args)
    }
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
async function click(page, selector, touch = false) {
  // Native anchor navigation may still be scrolling. Do not select or
  // measure a moving target: wait for consecutive stable, hittable frames.
  await page.$eval(selector, async el=>{
    el.scrollIntoView({block:'center',inline:'center',behavior:'instant'})
    let last='', stable=0
    for(let frame=0;frame<180;frame++){
      await new Promise(resolve=>requestAnimationFrame(resolve))
      const r=el.getBoundingClientRect()
      const key=[r.x,r.y,r.width,r.height,window.scrollY].map(Math.round).join(',')
      const hit=el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
      stable=hit&&key===last?stable+1:0
      if(stable>=6)return
      if(!hit)el.scrollIntoView({block:'center',inline:'center',behavior:'instant'})
      last=key
    }
    throw Error('Could not settle pointer target')
  })
  const before = await page.evaluate(()=>window.scrollY)
  if (touch) {
    const rect=await page.$eval(selector,el=>{const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})
    await page.touchscreen.tap(rect.x,rect.y)
  } else {
    await page.click(selector)
  }
  await page.evaluate(()=>window.__focusAfterAction=document.activeElement)
  return before
}

async function current(page, index, inModal = false) {
  const selector = (inModal ? modal : figure) + ' img'
  const source = '/products/lampa/' + images[index]
  await page.waitForFunction((selector, source)=>{
    const image=document.querySelector(selector)
    return image?.getAttribute('src')===source && image.complete && image.naturalWidth>0
  }, {timeout: 5000}, selector, source)
  // Wait for the selected item to be fully visible and for horizontal
  // panning (if any) to settle at the clamped center.
  await page.waitForFunction(selector=>{
    const active=document.querySelector(selector)
    if(active?.getAttribute('aria-pressed')!=='true')return false
    const strip=active.parentElement, item=active.getBoundingClientRect(), row=strip.getBoundingClientRect()
    const max=strip.scrollWidth-strip.clientWidth
    const centered=Math.max(0,Math.min(max,strip.scrollLeft+item.left-row.left-(strip.clientWidth-item.width)/2))
    return item.left>=row.left-2 && item.right<=row.right+2 && Math.abs(strip.scrollLeft-centered)<2
  }, {timeout: 5000}, thumb(index))
  return true
}
async function scrollPosition(page) {
  return page.evaluate(()=>{
    const active=document.querySelector('#lampa-examples button[aria-pressed=true]'), strip=active.parentElement
    return { x:strip.scrollLeft, max:strip.scrollWidth-strip.clientWidth, y:window.scrollY, focusRetained:document.activeElement===window.__focusAfterAction }
  })
}
async function shot(page, filename, section) {
  if (!screenshotDir) return
  if (section) {
    // Finish any smooth anchor animation before taking evidence.
    const offset=page.viewport().width<=390?50:96
    await page.waitForFunction((section,offset)=>{
      const delta=document.querySelector(section).getBoundingClientRect().top-offset
      if(Math.abs(delta)<4)return true
      window.scrollTo({top:window.scrollY+delta,behavior:'instant'})
      return false
    },{timeout:5000},section,offset)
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
    const install=await page.evaluate(()=>{
      const a=document.querySelector('#lampa-install a[href="/plugins/vkify.js"]'), b=document.querySelector('#lampa-install button')
      const ar=a.getBoundingClientRect(), br=b.getBoundingClientRect(), range=document.createRange()
      range.selectNodeContents(a)
      const lines=[...range.getClientRects()]
      return {url:a.textContent, href:a.getAttribute('href'), lines:lines.length, width:Math.round(ar.width), under:br.top>=ar.bottom-0.1, contained:lines.every(r=>r.left>=ar.left-1&&r.right<=ar.right+1)}
    })
    check(tag+' full plugin URL without clipping, copy below only on phones',
      [install.url,install.href,install.contained,install.under,install.lines], ['https://vkify.ru/plugins/vkify.js','/plugins/vkify.js',true,width<=390,width===320?2:1])
    console.log('INSTALL',tag,JSON.stringify(install))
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
    const keyboardY=await page.evaluate(()=>{window.__focusAfterAction=document.activeElement;window.__thumbnailScrolls=[];return window.scrollY})
    await page.keyboard.press('ArrowLeft')
    check(tag+' keyboard Previous wraps to final screenshot and reveals thumbnail',await current(page,6,true))
    let position=await scrollPosition(page)
    check(tag+' keyboard wrap reaches final thumbnail, without vertical movement or lost focus',
      [Math.abs(position.x-position.max)<2,Math.abs(position.y-keyboardY)<2,position.focusRetained],[true,true,true])
    const modes=await page.evaluate(()=>window.__thumbnailScrolls)
    check(tag+' respects reduced motion and avoids scroll on a fitting row',width===320?modes.length>0&&modes.every(mode=>mode==='auto'):width===390?modes.includes('smooth'):modes.length===0)
    await page.keyboard.press('ArrowRight')
    check(tag+' keyboard Next wraps to first screenshot',await current(page,0,true))
    position=await scrollPosition(page)
    check(tag+' first thumbnail is visible again and focus retained',
      [Math.abs(position.x)<2,Math.abs(position.y-keyboardY)<2,position.focusRetained],[true,true,true])
    await page.keyboard.press('Escape')
    await page.waitForSelector(modal,{hidden:true})
    check(tag+' Escape closes and restores first selection',await current(page,0))

    const prev = figure+' button[aria-label="'+(en?'Previous screenshot':'Предыдущий снимок')+'"]'
    const next = figure+' button[aria-label="'+(en?'Next screenshot':'Следующий снимок')+'"]'
    const touch=width<=390
    let before=await click(page,prev,touch)
    check(tag+' figure Previous wraps via '+(touch?'touch':'pointer'),await current(page,6))
    position=await scrollPosition(page)
    check(tag+' last selected thumbnail visible with no vertical jump or focus loss',
      [Math.abs(position.x-position.max)<2,Math.abs(position.y-before)<2,position.focusRetained],[true,true,true])
    if(width===390 && lang==='ru' && theme==='dark')await shot(page,'lampa-mobile-last-thumbnail.png',gallery)
    before=await click(page,next,touch)
    check(tag+' figure Next wraps via '+(touch?'touch':'pointer'),await current(page,0))
    position=await scrollPosition(page)
    check(tag+' first selected thumbnail visible with no vertical jump or focus loss',
      [Math.abs(position.x)<2,Math.abs(position.y-before)<2,position.focusRetained],[true,true,true])
    if ((width===390 && lang==='ru' && theme==='dark') || (width===1440 && lang==='en' && theme==='light')) {
      // Verify all thumbnails and actual reopening after deliberate selection.
      // The fix must not reset a chosen screenshot.
      if(touch){
        // Native horizontal touch scrolling does not select a different slide
        // or get overridden by the selected-thumbnail effect.
        const r=await page.$eval(thumb(0),el=>{
          el.parentElement.scrollIntoView({block:'center',behavior:'instant'})
          const r=el.parentElement.getBoundingClientRect()
          return {x:r.right-25,y:r.top+r.height/2}
        })
        await page.touchscreen.touchStart(r.x,r.y)
        for(let i=1;i<=6;i++){await page.touchscreen.touchMove(r.x-i*22,r.y)}
        await page.touchscreen.touchEnd()
        await page.waitForFunction(()=>document.querySelector('#lampa-examples button[aria-pressed=true]').parentElement.scrollLeft>20,{timeout:5000})
        // A tap during inertial touch scrolling cancels momentum rather than
        // activating a control. Wait for the real strip to settle before tapping.
        await page.evaluate(async()=>{
          const strip=document.querySelector('#lampa-examples button[aria-pressed=true]').parentElement
          let last=strip.scrollLeft, stable=0
          for(let frame=0;frame<180;frame++){
            await new Promise(resolve=>requestAnimationFrame(resolve))
            stable=Math.abs(strip.scrollLeft-last)<0.1?stable+1:0
            last=strip.scrollLeft
            if(stable>=8)return
          }
          throw Error('Touch scroll did not settle')
        })
        check(tag+' manual touch swipe works without changing selected image',await page.$eval(thumb(0),el=>el.getAttribute('aria-pressed')),'true')
        const visibleIndex=await page.$eval(thumb(0),el=>{
          const strip=el.parentElement,r=strip.getBoundingClientRect()
          return [...strip.children].findIndex(x=>{const b=x.getBoundingClientRect();return b.left>=r.left&&b.right<=r.right})
        })
        assert.ok(visibleIndex>=0,'A thumbnail must be visible after swiping')
        await click(page,thumb(visibleIndex),true)
        check(tag+' tapping a thumbnail after a manual swipe selects it',await current(page,visibleIndex))
        await click(page,thumb(0),true)
        await current(page,0)
      }
      // Tab and Enter activate a thumbnail without moving focus elsewhere.
      await page.$eval(thumb(0),el=>{el.scrollIntoView({block:'center',inline:'center',behavior:'instant'});el.focus({preventScroll:true})})
      await page.keyboard.press('Tab')
      check(tag+' Tab focuses next thumbnail',await page.$eval(thumb(1),el=>document.activeElement===el))
      await page.keyboard.press('Enter')
      check(tag+' keyboard activates and reveals thumbnail',await current(page,1))
      check(tag+' keyboard thumbnail focus retained',await page.$eval(thumb(1),el=>document.activeElement===el))
      await click(page,thumb(0),touch)
      await current(page,0)
      for(const i of [1,2,3,4,5,6,0]){
        const before=await click(page,thumb(i),touch)
        check(tag+' thumbnail selects and becomes visible for image '+(i+1),await current(page,i))
        position=await scrollPosition(page)
        check(tag+' thumbnail selection retains focus and page scroll '+(i+1),
          [Math.abs(position.y-before)<2,position.focusRetained],[true,true])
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
      // Opposite arrow presses during panning must finish at the final selected item.
      await page.keyboard.press('ArrowLeft')
      await page.keyboard.press('ArrowRight')
      check(tag+' fast opposite key presses keep last selected image in view',await current(page,4,true))
      await page.keyboard.press('Escape')
      await page.waitForSelector(modal,{hidden:true})
      if(width===390)await shot(page,'lampa-mobile-install.png','#lampa-install')
      await click(page,'#lampa-install button',touch)
      check(tag+' exact plugin URL copied (mock clipboard)',await page.evaluate(()=>window.__copied),'https://vkify.ru/plugins/vkify.js')
      await page.waitForFunction(en=>document.querySelector('#lampa-install [role=status]').textContent===(en?'Copied':'Скопировано'),{},en)
      await page.evaluate(()=>window.__rejectCopy=true)
      await click(page,'#lampa-install button',touch)
      await page.waitForFunction(en=>document.querySelector('#lampa-install [role=status]').textContent===(en?'Copy the link manually':'Скопируйте ссылку вручную'),{},en)
      check(tag+' clipboard denial still offers manual copy',true)
      await click(page,'#lampa-install a[href="/docs/lampa"]')
      await page.waitForFunction(()=>location.pathname==='/docs/lampa',{timeout:5000})
      // Wait for the guide to commit, not only the URL change (Suspense can
      // keep the previous route visible until its cold chunk resolves).
      await page.waitForSelector('[data-docs-article]',{visible:true})
      check(tag+' documentation opened',true)
      await page.goBack({waitUntil:'networkidle2'})
      await page.waitForSelector(figure)
      // Back restores the installation scroll position, so the lazy
      // screenshot might not have loaded yet. Bring it into view.
      await page.$eval(figure,el=>el.scrollIntoView({block:'center',behavior:'instant'}))
      check(tag+' remounted page starts from screenshot 1',await current(page,0))
    }
    if(width===320 && lang==='ru' && theme==='light')await shot(page,'lampa-small-phone-install.png','#lampa-install')
    if(width===820 && lang==='en' && theme==='light')await shot(page,'lampa-tablet-install.png','#lampa-install')
    check(tag+' no uncaught application errors',errors,[])
    await context.close()
  }
  // A desktop-to-phone resize must also reveal the already selected item.
  {
    const {page,context}=await newPage(1440,'en','dark')
    await click(page,'main a[href="#lampa-examples"]')
    await current(page,0)
    await click(page,figure+' button[aria-label="Previous screenshot"]')
    await current(page,6)
    await page.setViewport({width:390,height:844,deviceScaleFactor:1,isMobile:false,hasTouch:false})
    await page.$eval(figure,el=>el.scrollIntoView({block:'center',behavior:'instant'}))
    check('desktop to phone resize reveals selected seventh thumbnail',await current(page,6))
    const resized=await scrollPosition(page)
    check('resize pans to last thumbnail',resized.max>0&&Math.abs(resized.x-resized.max)<2)
    await context.close()
  }
  console.log('Lampa browser checks:',passed)
} finally { await browser.close() }
