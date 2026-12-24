#!/usr/bin/env node
/**
 * Verify the retired website catalog against actual production prerender
 * artifacts and a client-only build, using only local assets and mock bridge.
 * Run: node scripts/test-wallpaper-retirement.mjs <production dir> <client dir>
 * Optional VKIFY_TEST_SCREENSHOTS directory. No real VK account/extension.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer'
import { legacyWallpaperRedirects, BACKGROUND_DOC, WEB_WALLPAPER_GUIDE } from '../src/data/legacyWallpaperRoutes.js'
import { themes } from '../src/data/themes.js'

const production=path.resolve(process.argv[2]||'dist')
const client=path.resolve(process.argv[3]||production)
const publicDir=fileURLToPath(new URL('../public/',import.meta.url))
const shots=process.env.VKIFY_TEST_SCREENSHOTS
if(shots)await fs.mkdir(shots,{recursive:true})
const origin='http://127.0.0.1:49197', mediaOrigin='https://vkify.ru'
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.gif':'image/gif','.svg':'image/svg+xml','.mp4':'video/mp4','.woff2':'font/woff2'}
let count=0
function check(label, actual, expected=true){
  assert.deepEqual(actual,expected,label)
  count++;console.log('PASS',label)
}
function digest(bytes){return createHash('sha256').update(bytes).digest('hex')}
const sitemap=await fs.readFile(path.join(production,'sitemap.xml'),'utf8')
check('sitemap no longer lists retired catalog URLs',!/\<loc\>https:\/\/vkify\.ru\/wallpapers(?:\/[^<]*)?<\/loc\>/.test(sitemap))
check('sitemap lists canonical authoring guide and background documentation',sitemap.includes('https://vkify.ru/docs/web-wallpapers')&&sitemap.includes('https://vkify.ru/docs/view'))
check('all theme prerenders exist',(await fs.readdir(path.join(production,'themes'),{withFileTypes:true})).filter(e=>e.isDirectory()).length,themes.length)
for(const route of legacyWallpaperRedirects){
  const html=await fs.readFile(path.join(production,route.path.slice(1),'index.html'),'utf8')
  check(route.path+' static compatibility stub with noindex, canonical and fallback',
    [html.includes('name="robots" content="noindex"'),html.includes('location.replace('+JSON.stringify(route.target)),html.includes('href="https://vkify.ru'+route.target.split('#')[0]+'"'),html.includes('http-equiv="refresh"'),html.includes('href="'+route.target+'"'),!html.includes('id="root"')],
    [true,true,true,true,true,true])
}
const guideHtml=await fs.readFile(path.join(production,'docs/web-wallpapers/index.html'),'utf8')
check('guide is prerendered at its new canonical URL',guideHtml.includes('id="publish-web-wallpaper"')&&guideHtml.includes('rel="canonical" href="https://vkify.ru/docs/web-wallpapers"'))
const assets=(await fs.readdir(path.join(publicDir,'wallpapers'),{recursive:true,withFileTypes:true})).filter(e=>e.isFile())
for(const asset of assets){
  const file=path.join(asset.parentPath,asset.name)
  const relative=path.relative(publicDir,file)
  const original=await fs.readFile(file), built=await fs.readFile(path.join(production,relative))
  check('legacy raw asset unchanged: '+relative,digest(built),digest(original))
}
const chunks=await fs.readdir(path.join(production,'assets'))
check('no catalog-only JS chunk was emitted',!chunks.some(file=>/^(Wallpapers|WallpaperDetail|useVideoMeta)-/.test(file)))

const browser=await puppeteer.launch({headless:true,
  ...(process.env.VKIFY_TEST_CHROME?{executablePath:process.env.VKIFY_TEST_CHROME}:{}),
  args:['--disable-background-networking','--disable-sync','--no-first-run','--disable-extensions','--autoplay-policy=user-gesture-required','--mute-audio','--host-resolver-rules=MAP * ~NOTFOUND']
})
async function newPage({width=1440,lang='ru',theme='dark',staticPages=false,connected=false}={}){
  const dir=staticPages?production:client
  const context=await browser.createBrowserContext(),page=await context.newPage()
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.setViewport({width,height:width>=820?1000:844,deviceScaleFactor:1,isMobile:width<=390,hasTouch:width<=390})
  if(width<=390)await page.setUserAgent('Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Mobile Safari/537.36')
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}])
  await page.evaluateOnNewDocument((lang,theme,connected)=>{
    if(window!==window.top)return
    localStorage.setItem('vkify-lang',lang);localStorage.setItem('vkify-theme',theme)
    window.__writes=[]
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.__copied=text}},configurable:true})
    if(connected)window.addEventListener('message',e=>{
      if(e.source!==window||e.origin!==location.origin)return
      const {type,settings,requestId}=e.data||{}
      if(type==='VKIFY_GET_SETTINGS')window.postMessage({type:'VKIFY_EXTENSION_READY',version:'2.4.0',settings:{}},location.origin)
      if(type==='VKIFY_SAVE_SETTINGS'){
        window.__writes.push(settings)
        window.postMessage({type:'VKIFY_SETTINGS_SAVED',requestId,settings},location.origin)
      }
    })
  },lang,theme,connected)
  await page.setRequestInterception(true)
  page.on('request',async request=>{
    try{
      const url=new URL(request.url())
      if(url.protocol==='data:')return request.continue()
      // The real old asset URLs are only fulfilled from the user's built files.
      if(url.origin!==origin&&!(url.origin===mediaOrigin&&url.pathname.startsWith('/wallpapers/')))return request.abort()
      if(request.method()!=='GET')return request.abort()
      let file=path.resolve(dir,'.'+decodeURIComponent(url.pathname))
      if(file!==dir&&!file.startsWith(dir+path.sep))return request.abort()
      if(request.isNavigationRequest()&&!path.extname(url.pathname)){
        const index=path.join(file,'index.html')
        if(staticPages&&await fs.access(index).then(()=>true,()=>false))file=index
        else file=path.join(dir,'index.html')
      }
      const body=await fs.readFile(file)
      await request.respond({contentType:mime[path.extname(file)]||'application/octet-stream',body})
    }catch{if(!request.isInterceptResolutionHandled())await request.abort().catch(()=>{})}
  })
  return {page,context,errors}
}
async function go(page,url){
  await page.goto(origin+url,{waitUntil:'domcontentloaded'}).catch(error=>{if(!/ERR_ABORTED/.test(error.message))throw error})
}
async function waitBackground(page,lang){
  await page.waitForFunction(()=>location.pathname==='/docs/view'&&location.hash==='#custom_background',{timeout:15000})
  await page.waitForSelector('#custom_background',{timeout:15000})
  await page.waitForFunction(lang=>document.querySelector('#custom_background').innerText.includes(lang==='ru'?'Фотообои':'Photo wallpapers'),{timeout:10000},lang)
  return page.$eval('#custom_background',el=>({text:el.innerText,link:el.querySelector('a[href="/docs/web-wallpapers"]')?.getAttribute('href'),top:el.getBoundingClientRect().top}))
}
async function click(page,selector){
  await page.waitForSelector(selector,{timeout:10000})
  await page.$eval(selector,async el=>{
    el.scrollIntoView({block:'center',behavior:'instant'})
    let last='',stable=0
    for(let i=0;i<180;i++){
      await new Promise(resolve=>requestAnimationFrame(resolve))
      const r=el.getBoundingClientRect(),key=[r.x,r.y,r.width,r.height].map(Math.round).join(',')
      const hit=el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
      stable=hit&&key===last?stable+1:0
      if(stable>=6)return
      if(!hit&&r.height>0)el.scrollIntoView({block:'center',behavior:'instant'})
      last=key
    }
    throw Error('Could not settle visible pointer target: '+el.getAttribute('href'))
  })
  await page.click(selector)
}
async function noCatalogLinks(page){
  return page.evaluate(()=>!Array.from(document.querySelectorAll('a[href]')).some(a=>/^\/wallpapers(?:\/|$)/.test(new URL(a.href,location.href).pathname)))
}
async function capture(page,name){
  if(shots)await page.screenshot({path:path.join(shots,name)})
}
try{
  // Exercise every historical public page with the actual production HTML
  // redirect, not only the React fallback.
  const prod=await newPage({staticPages:true,width:1440,lang:'ru',theme:'light'})
  for(const entry of legacyWallpaperRedirects){
    if(entry.preserveHash){
      await go(prod.page,entry.path+'#publish-web-wallpaper')
      await prod.page.waitForFunction(()=>location.pathname==='/docs/web-wallpapers'&&location.hash==='#publish-web-wallpaper',{timeout:10000})
      await prod.page.waitForSelector('#publish-web-wallpaper')
      check('production popup guide URL resolves and preserves its anchor',await prod.page.$eval('#publish-web-wallpaper',el=>el.innerText.includes('Публикация')))
    }else{
      await go(prod.page,entry.path+'?type=image')
      const bg=await waitBackground(prod.page,'ru')
      check('production old URL lands in real background guide: '+entry.path,bg.link,WEB_WALLPAPER_GUIDE)
      check('old filter parameters discarded: '+entry.path,await prod.page.evaluate(()=>location.search),'')
    }
  }
  await prod.context.close()

  // Client-side and fallback routing matrix. Theme and language remain intact.
  for(const width of [320,390,820,1440])for(const lang of ['ru','en'])for(const theme of ['dark','light']){
    const {page,context,errors}=await newPage({width,lang,theme})
    const tag=[width,lang,theme].join(' ')
    await go(page,'/wallpapers?type=video')
    const bg=await waitBackground(page,lang)
    check(tag+' old listing points to the in-extension catalog instructions',bg.link,WEB_WALLPAPER_GUIDE)
    await page.waitForFunction(()=>{const r=document.getElementById('custom_background').getBoundingClientRect();return r.top>=50&&r.top<200},{timeout:8000})
    check(tag+' background anchor landed below sticky header',true)
    check(tag+' no catalog links or horizontal overflow in docs',await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth)&&await noCatalogLinks(page))
    check(tag+' selected language and theme persisted',await page.evaluate(()=>[document.documentElement.lang,document.documentElement.classList.contains('dark')]),[lang,theme==='dark'])
    if(width===390&&lang==='ru'&&theme==='dark')await capture(page,'legacy-wallpapers-background-doc-mobile.png')
    await click(page,'#custom_background a[href="/docs/web-wallpapers"]')
    await page.waitForFunction(()=>location.pathname==='/docs/web-wallpapers')
    await page.waitForSelector('#basic-web-wallpaper')
    check(tag+' guide reachable from docs with HTML template',await page.$eval('#basic-web-wallpaper pre',el=>el.innerText.includes('<canvas')))
    check(tag+' new guide has no catalog links',await noCatalogLinks(page))
    if(width===820&&lang==='en'&&theme==='light')await capture(page,'web-wallpaper-guide-en-light.png')
    await go(page,'/wallpapers/stale-id')
    check(tag+' unknown old detail falls back to background docs',(await waitBackground(page,lang)).link,WEB_WALLPAPER_GUIDE)
    await go(page,'/')
    await page.waitForSelector('[data-theme-preview]')
    if(width<1024){
      const label=lang==='ru'?'Меню':'Menu'
      await click(page,'button[aria-label="'+label+'"]')
      const navLink='[class*="max-w-sm"][class*="xl:hidden"] a[href="/themes"]'
      await page.waitForSelector(navLink)
      check(tag+' mobile menu has themes and no retired catalog',await noCatalogLinks(page))
      await click(page,navLink)
    }else{
      check(tag+' desktop navigation and footer have no retired catalog',await noCatalogLinks(page))
      await click(page,'header nav a[href="/themes"]')
    }
    await page.waitForFunction(()=>location.pathname==='/themes',{timeout:5000})
    await page.waitForSelector('main a[href="/themes/dracula"]')
    check(tag+' live theme cards retained',await page.$$eval('main a[href^="/themes/"]',a=>a.length),themes.length)
    check(tag+' no horizontal overflow in theme catalog',await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
    check(tag+' no uncaught application errors',errors,[])
    if(width===1440&&lang==='ru'&&theme==='dark'){
      await capture(page,'themes-catalog-retained.png')
      await click(page,'main a[href="/themes/dracula"]')
      await page.waitForSelector('[data-preview-profile-columns]')
      await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
      await capture(page,'theme-live-preview-retained.png')
    }
    await context.close()
  }

  // Verify original share links, background rendering and explicit theme
  // application through the real UI with an isolated, acknowledged mock.
  const {page,context,errors}=await newPage({width:390,connected:true})
  const apply='main button[data-theme-apply="mobile"][aria-busy="false"]'
  await go(page,'/themes?q=Dracula')
  await page.waitForSelector('main a[href="/themes/dracula"]')
  check('theme search still filters to Dracula',await page.$$eval('main a[href^="/themes/"]',a=>a.length),1)
  await click(page,'main a[href="/themes/dracula"]')
  await page.waitForSelector('[data-preview-profile-columns]')
  await page.waitForSelector(apply)
  check('theme live preview is rendered and no automatic write occurs',await page.evaluate(()=>window.__writes.length),0)
  const applyY=await page.$eval(apply,el=>Math.round(el.getBoundingClientRect().top+scrollY))
  console.log('MEASURE theme apply button document Y at 390px:',applyY)
  await click(page,apply)
  await page.waitForFunction(()=>window.__writes.length>0)
  const write=await page.evaluate(()=>window.__writes[0])
  check('explicit apply sends exact Dracula color settings',[write.custom_theme,write.custom_accent],[themes.find(t=>t.id==='dracula').config.custom_theme,themes.find(t=>t.id==='dracula').config.custom_accent])
  await page.waitForFunction(()=>[...document.querySelectorAll('button')].some(b=>b.textContent.includes('Применено!')))
  check('theme shows genuine mock acknowledgement',true)
  // Same real share button produces a supported encoded preview URL.
  const copy=await page.waitForFunction(()=>[...document.querySelectorAll('main button')].find(b=>b.textContent.trim()==='Скопировать ссылку'))
  await copy.asElement().click()
  const shared=await page.evaluate(()=>window.__copied)
  check('copy produces a shareable theme URL',shared.startsWith(origin+'/theme/'))
  await go(page,new URL(shared).pathname)
  await page.waitForSelector('[data-preview-profile-columns]')
  check('shared theme preview opens',await page.$eval('main h1',el=>el.innerText),'Dracula')
  const oldMedia=[
    ['image','/wallpapers/images/gargantua-black.jpg','img'],
    ['video','/wallpapers/video/2331556789/leon-in-his-porsche.mp4','video'],
    ['web','/wallpapers/web/vkify-aurora-flow/index.html','iframe'],
  ]
  for(const [background_type,source,element] of oldMedia){
    const value=mediaOrigin+source
    const encoded=Buffer.from(JSON.stringify({v:1,p:{custom_theme:'#24283b',custom_accent:'#7aa2f7',custom_background:value,background_type},n:'Legacy fixture'})).toString('base64url')
    await go(page,'/theme/'+encoded)
    await page.waitForSelector(element+'[src="'+value+'"]')
    check('legacy '+background_type+' background preview preserves published resource',true)
    if(background_type==='image'){
      await page.waitForFunction(value=>[...document.images].some(img=>img.src===value&&img.complete&&img.naturalWidth>0),{timeout:10000},value)
      check('legacy image actually loads from original bytes',true)
      await page.waitForSelector(apply)
      await click(page,apply)
      await page.waitForFunction(value=>window.__writes.some(s=>s.custom_background===value),{timeout:5000},value)
      check('applying shared theme preserves exact old background URL',true)
    }
    if(background_type==='web'){
      await page.waitForFunction(value=>[...document.querySelectorAll('iframe')].some(el=>el.src===value),{},value)
      check('web wallpaper iframe retained',await page.$eval('iframe[src="'+value+'"]',el=>el.getAttribute('sandbox')),'allow-scripts')
    }
  }
  check('theme/apply/share path no uncaught errors',errors,[])
  await context.close()
  console.log('Wallpaper retirement checks:',count)
} finally { await browser.close() }
