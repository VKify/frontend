#!/usr/bin/env node
/** Browser regressions for published theme synchronization and mobile actions.
 * Run: node scripts/test-theme-catalog.mjs <Vite client build dir>
 * Optional VKIFY_TEST_SCREENSHOTS directory. No real VK or extension session.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import puppeteer from 'puppeteer'
import { themes, themeCategories } from '../src/data/themes.js'
const dir=path.resolve(process.argv[2]||'dist')
const shots=process.env.VKIFY_TEST_SCREENSHOTS
if(shots)await fs.mkdir(shots,{recursive:true})
const origin='http://127.0.0.1:49197',mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'}
const newIds=['moss','lagoon','warm-terracotta','warm-rose-gold','cool-glacier','cool-blueberry']
let count=0
function check(name,actual,expected=true){assert.deepEqual(actual,expected,name);count++;console.log('PASS',name)}
function contrast(a,b){
  const luminance=rgb=>{const values=rgb.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return values[0]*.2126+values[1]*.7152+values[2]*.0722}
  const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)
}
const browser=await puppeteer.launch({headless:true,
  ...(process.env.VKIFY_TEST_CHROME?{executablePath:process.env.VKIFY_TEST_CHROME}:{}),
  args:['--disable-background-networking','--disable-sync','--no-first-run','--disable-extensions','--host-resolver-rules=MAP * ~NOTFOUND']
})
async function setup({width=1440,lang='ru',theme='dark',connected=true}={}){
  const context=await browser.createBrowserContext(),page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.setViewport({width,height:width>=820?1000:844,deviceScaleFactor:1,isMobile:width<=390,hasTouch:width<=390})
  if(width<=390)await page.setUserAgent('Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Mobile Safari/537.36')
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}])
  await page.evaluateOnNewDocument((lang,theme,connected)=>{
    if(window!==window.top)return
    localStorage.setItem('vkify-lang',lang);localStorage.setItem('vkify-theme',theme)
    window.__writes=[];window.__rejectApply=false
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.__copied=text}},configurable:true})
    if(connected)window.addEventListener('message',e=>{
      if(e.source!==window||e.origin!==location.origin)return
      const {type,settings,requestId}=e.data||{}
      if(type==='VKIFY_GET_SETTINGS')window.postMessage({type:'VKIFY_EXTENSION_READY',version:'2.4.0',settings:{}},location.origin)
      if(type==='VKIFY_SAVE_SETTINGS'){
        window.__writes.push(settings)
        window.postMessage(window.__rejectApply?{type:'VKIFY_SETTINGS_ERROR',requestId}:{type:'VKIFY_SETTINGS_SAVED',requestId,settings},location.origin)
      }
    })
  },lang,theme,connected)
  await page.setRequestInterception(true)
  page.on('request',async request=>{
    try{
      const url=new URL(request.url())
      if(url.protocol==='data:')return request.continue()
      if(url.origin!==origin||request.method()!=='GET')return request.abort()
      let file=path.resolve(dir,'.'+decodeURIComponent(url.pathname))
      if(file!==dir&&!file.startsWith(dir+path.sep))return request.abort()
      if(request.isNavigationRequest()&&!path.extname(url.pathname))file=path.join(dir,'index.html')
      await request.respond({contentType:mime[path.extname(file)]||'application/octet-stream',body:await fs.readFile(file)})
    }catch{if(!request.isInterceptResolutionHandled())await request.abort().catch(()=>{})}
  })
  return {page,context,errors}
}
async function go(page,url){await page.goto(origin+url,{waitUntil:'networkidle2'})}
async function click(page,selector){
  await page.waitForSelector(selector,{visible:true})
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
    throw Error('Could not settle pointer target')
  })
  await page.click(selector)
}
async function capture(page,name){if(shots){await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:path.join(shots,name)})}}
const card=id=>'main a[href="/themes/'+id+'"]'
const apply=width=>'button[data-theme-apply="'+(width<1024?'mobile':'desktop')+'"]'
const visibleApply=async(page,width)=>{
  await page.waitForSelector(apply(width)+'[aria-busy="false"]',{visible:true})
  return page.evaluate(()=>{
    const buttons=[...document.querySelectorAll('[data-theme-apply]')].filter(b=>b.offsetWidth>0&&b.offsetHeight>0)
    const b=buttons[0],r=b.getBoundingClientRect(),preview=document.querySelector('[data-preview-profile-columns]')?.getBoundingClientRect()
    return {count:buttons.length,variant:b.dataset.themeApply,y:Math.round(r.top+scrollY),top:r.top,bottom:r.bottom,view:innerHeight,height:r.height,previewTop:preview?.top}
  })
}
try{
  check('six new exact preset IDs are included',themes.filter(t=>newIds.includes(t.id)).map(t=>t.id).sort(),[...newIds].sort())
  check('all published colors are dark; no useless light filter',themes.every(t=>t.tags.includes('dark')&&!t.tags.includes('light')))

  for(const width of [320,390,820,1440])for(const lang of ['ru','en'])for(const theme of ['dark','light']){
    const tag=[width,lang,theme].join(' '),{page,context,errors}=await setup({width,lang,theme})
    await go(page,'/themes')
    await page.waitForSelector(card('moss'))
    check(tag+' all 78 cards present',await page.$$eval('main a[href^="/themes/"]',a=>a.length),themes.length)
    check(tag+' only actual categories, no redundant mode filters',await page.$$eval('main button[aria-pressed]',a=>a.length),themeCategories.length)
    const visual=await page.evaluate(()=>{const span=document.querySelector('main h1 span');let el=span;while(el&&getComputedStyle(el).backgroundColor==='rgba(0, 0, 0, 0)')el=el.parentElement;return{foreground:getComputedStyle(span).color,background:getComputedStyle(el).backgroundColor}})
    check(tag+' title reaches large-text contrast >=3:1',contrast(visual.foreground,visual.background)>=3)
    check(tag+' displayed tags localized',await page.$eval(card('moss'),(el,lang)=>el.innerText.includes(lang==='ru'?'Тёмная':'Dark')&&el.innerText.includes(lang==='ru'?'Природа':'Nature'),lang))
    check(tag+' catalog does not overflow',await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
    // Use real category button, then open a late-added theme and use Back.
    const button=await page.waitForFunction(text=>[...document.querySelectorAll('main button[aria-pressed]')].find(el=>el.innerText.trim()===text),{},lang==='ru'?'Природа':'Nature')
    await button.asElement().click()
    await page.waitForFunction(()=>new URLSearchParams(location.search).get('category')==='nature')
    await page.waitForSelector(card('lagoon'))
    // The URL is replaced synchronously; React commits the filtered list on
    // the following render. Wait for the exact expected DOM, not merely a
    // card that was already present before clicking, then retain the assertion.
    const expectedNature = themes.filter(t=>t.category==='nature').map(t=>'/themes/'+t.id)
    await page.waitForFunction(expected=>JSON.stringify([...document.querySelectorAll('main a[href^="/themes/"]')].map(a=>a.getAttribute('href')))===JSON.stringify(expected),{},expectedNature)
    check(tag+' native category filters both newly synchronized nature themes',await page.$$eval('main a[href^="/themes/"]',a=>a.length),themes.filter(t=>t.category==='nature').length)
    if(width===1440&&lang==='ru'&&theme==='dark')await capture(page,'themes-nature-78.png')
    await click(page,card('moss'))
    await page.waitForSelector('[data-preview-profile-columns]')
    await page.waitForFunction(()=>location.pathname==='/themes/moss')
    let action=await visibleApply(page,width)
    check(tag+' exactly one accessible visible apply button',[action.count,action.variant],[1,width<1024?'mobile':'desktop'])
    check(tag+' no auto application before click',await page.evaluate(()=>window.__writes.length),0)
    check(tag+' full live preview remains present',await page.$('[data-preview-profile-columns]')!==null)
    if(width<1024){
      check(tag+' mobile apply above preview and within first viewport',action.top>=64&&action.bottom<=action.view&&action.height>=44&&action.y<220&&action.previewTop>action.bottom)
    }
    if(width===390&&lang==='ru'&&theme==='dark')await capture(page,'moss-mobile-apply.png')
    if(width===1440&&lang==='en'&&theme==='light')await capture(page,'moss-desktop-preview.png')
    check(tag+' theme detail no horizontal overflow',await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
    await page.goBack({waitUntil:'networkidle2'})
    await page.waitForFunction(()=>location.pathname==='/themes')
    check(tag+' Back preserves category URL and selected filter',await page.evaluate(()=>new URLSearchParams(location.search).get('category')),'nature')
    check(tag+' no application errors',errors,[])
    await context.close()
  }
  // Apply every new preset through a same-origin acknowledged mock.
  const {page,context,errors}=await setup({width:390,connected:true})
  for(const id of newIds){
    const preset=themes.find(t=>t.id===id)
    await go(page,'/themes/'+id)
    await page.waitForSelector('[data-preview-profile-columns]')
    await visibleApply(page,390)
    await click(page,apply(390))
    await page.waitForFunction(()=>window.__writes.length===1)
    check(id+' exact existing apply contract',await page.evaluate(()=>window.__writes[0]),preset.config)
    await page.waitForFunction(()=>document.querySelector('[data-theme-apply="mobile"]').innerText.includes('Применено!'))
    check(id+' acknowledged apply state',true)
  }
  await go(page,'/themes/moss')
  await visibleApply(page,390)
  await page.evaluate(()=>window.__rejectApply=true)
  await click(page,apply(390))
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('[role=alert]')).some(el=>el.offsetHeight>0))
  check('application error visible in mobile action panel',await page.$eval('[data-theme-apply="mobile"]',el=>el.parentElement.querySelector('[role=alert]')?.offsetHeight>0))
  await page.evaluate(()=>window.__rejectApply=false)
  await click(page,apply(390))
  await page.waitForFunction(()=>document.querySelector('[data-theme-apply="mobile"]').innerText.includes('Применено!'))
  check('explicit retry succeeds only after acknowledgement',await page.evaluate(()=>window.__writes.length),2)
  const copy=await page.waitForFunction(()=>[...document.querySelectorAll('main button')].find(el=>el.innerText.trim()==='Скопировать ссылку'))
  await copy.asElement().click()
  const shared=await page.evaluate(()=>window.__copied)
  check('new preset share URL generated',shared.startsWith(origin+'/theme/'))
  await go(page,new URL(shared).pathname)
  await page.waitForSelector('[data-preview-profile-columns]')
  const shareAction=await visibleApply(page,390)
  check('shared preview uses same accessible mobile apply panel',shareAction.y<220&&shareAction.count===1)
  await click(page,apply(390))
  await page.waitForFunction(()=>window.__writes.length===1)
  check('shared preview keeps exact colors and preset ID',await page.evaluate(()=>{const s=window.__writes[0];return [s.custom_theme_id,s.custom_theme,s.custom_accent]}),['moss','#18251b','#a3c975'])
  await go(page,'/themes?q=Природа')
  await page.waitForSelector(card('moss'))
  check('localized RU tag search finds canonical cards',await page.$$eval('main a[href^="/themes/"]',a=>a.length),themes.filter(t=>t.tags.includes('nature')).length)
  check('no errors in apply/share/search scenarios',errors,[])
  await context.close()
  // Absent extension: same top action must open the original accessible dialog.
  const absent=await setup({width:320,connected:false})
  await go(absent.page,'/themes/lagoon')
  await visibleApply(absent.page,320)
  await click(absent.page,apply(320))
  await absent.page.waitForSelector('dialog[open]')
  check('mobile apply still opens installation instead of silently writing',await absent.page.evaluate(()=>window.__writes.length),0)
  await absent.page.keyboard.press('Escape')
  await absent.page.waitForSelector('dialog[open]',{hidden:true})
  check('missing extension dialog restores focus to visible mobile CTA',await absent.page.$eval(apply(320),el=>document.activeElement===el))
  await absent.context.close()
  console.log('Theme catalog browser checks:',count)
} finally { await browser.close() }
