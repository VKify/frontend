
import fs from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
import puppeteer from 'puppeteer'
import { docsSearchIndex, searchDocs } from '../src/data/docsSearch.js'
import { DOCS } from '../src/data/docs.js'
import { lampaDocs } from '../src/data/lampaDocs.js'
import { WEB_WALLPAPER_GUIDE } from '../src/data/webWallpaperGuide.js'
const dir=path.resolve(process.argv[2]||'dist')
const shots=process.env.VKIFY_TEST_SCREENSHOTS
if(shots)await fs.mkdir(shots,{recursive:true})
const origin='http://127.0.0.1:49198'
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'}
let count=0
function check(name,actual,expected=true){assert.deepEqual(actual,expected,name);count++;console.log('PASS',name)}
const browser=await puppeteer.launch({headless:true,
  ...(process.env.VKIFY_TEST_CHROME?{executablePath:process.env.VKIFY_TEST_CHROME}:{}),
  args:['--disable-background-networking','--disable-sync','--no-first-run','--disable-extensions','--host-resolver-rules=MAP * ~NOTFOUND']
})
async function setup({width,lang,theme,reduced=true}){
  const context=await browser.createBrowserContext(),page=await context.newPage(),errors=[],requests=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.setViewport({width,height:width>=820?1000:844,deviceScaleFactor:1,isMobile:width<=390,hasTouch:width<=390})
  if(width<=390)await page.setUserAgent('Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Mobile Safari/537.36')
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'}])
  await page.evaluateOnNewDocument((lang,theme)=>{
    if(window!==window.top)return
    localStorage.setItem('vkify-lang',lang);localStorage.setItem('vkify-theme',theme)
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{if(window.__denyClipboard)throw Error('denied');window.__copied=text}},configurable:true})
    window.__denyClipboard=false
  },lang,theme)
  await page.setRequestInterception(true)
  page.on('request',async request=>{
    try{
      const url=new URL(request.url())
      requests.push(request.url())
      if(url.protocol==='data:')return request.continue()
      if(url.origin!==origin||request.method()!=='GET')return request.abort()
      let file=path.resolve(dir,'.'+decodeURIComponent(url.pathname))
      if(file!==dir&&!file.startsWith(dir+path.sep))return request.abort()
      if(request.isNavigationRequest()&&!path.extname(url.pathname))file=path.join(dir,'index.html')
      await request.respond({contentType:mime[path.extname(file)]||'application/octet-stream',body:await fs.readFile(file)})
    }catch{if(!request.isInterceptResolutionHandled())await request.abort().catch(()=>{})}
  })
  return {page,context,errors,requests}
}
async function go(page,url){ await page.goto(origin+url,{waitUntil:'networkidle2'});await page.waitForSelector('[data-docs-shell]') }
async function capture(page,name){if(shots){await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:path.join(shots,name)})}}
async function shell(page){
  return page.evaluate(()=>{
    const inner=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return [r.left+parseFloat(s.paddingLeft),r.right-parseFloat(s.paddingRight)].map(Math.round)}
    return {header:inner(document.querySelector('header nav')),docs:inner(document.querySelector('[data-docs-shell]')),article:document.querySelector('[data-docs-article]')?.getBoundingClientRect().width,articleLeft:document.querySelector('[data-docs-article]')?.getBoundingClientRect().left,articleRight:document.querySelector('[data-docs-article]')?.getBoundingClientRect().right,tocLeft:document.querySelector('[data-docs-toc=desktop]')?.getBoundingClientRect().left,proseBound:[...document.querySelectorAll('[data-docs-prose]')].every(e=>e.getBoundingClientRect().width<=parseFloat(getComputedStyle(e).fontSize)*52),overflow:document.documentElement.scrollWidth>innerWidth}
  })
}
async function anchor(page,id,{focus=false}={}){
  await page.waitForFunction(id=>location.hash==='#'+id,{},id)
  await page.waitForFunction(id=>{const e=document.getElementById(id);if(!e)return false;const top=e.getBoundingClientRect().top,margin=parseFloat(getComputedStyle(e).scrollMarginTop);return top>=Math.min(64,margin)&&top<=margin+40}, {timeout:8000},id)
  await page.waitForFunction(id=>[...document.querySelectorAll('[data-docs-toc] a[aria-current="location"]')].some(a=>a.getAttribute('href').endsWith('#'+id)),{timeout:8000},id)
  if(focus)check(id+' focus moved to destination heading',await page.evaluate(id=>document.activeElement===document.querySelector('#'+id+' h2'),id))
}
const search='[data-docs-palette] input'
const searchTrigger='[data-docs-search-trigger]'
const mobileToc='[data-docs-toc="mobile"]'
const desktopToc='[data-docs-toc="desktop"]'
async function type(page,text){
  if(!await page.$('dialog[data-docs-palette][open]')) {
    await page.$eval(searchTrigger,e=>{e.scrollIntoView({block:'center',behavior:'instant'});e.focus()});await page.keyboard.press('Enter')
    await page.waitForSelector('dialog[data-docs-palette][open]',{visible:true})
  }
  await page.$eval(search,e=>e.focus());await page.type(search,text,{delay:2})
}
async function link(page,width,id){
  const selector=(width<1280?mobileToc:desktopToc)+' a[href$="#'+id+'"]'
  if(width<1280){
    await page.waitForSelector(mobileToc+' summary',{visible:true})
    await page.$eval(mobileToc+' summary',el=>el.focus())
    await page.keyboard.press('Enter')
    await page.waitForFunction(()=>document.querySelector('[data-docs-toc="mobile"] details').open)
  }
  await page.waitForSelector(selector,{visible:true})
  await page.$eval(selector,el=>el.focus())
  await page.keyboard.press('Enter')
}
try{
  const documents=[...DOCS,lampaDocs,WEB_WALLPAPER_GUIDE]
  check('index includes all actual document pages',docsSearchIndex.filter(e=>e.kind==='page').length,documents.length)
  check('index includes every actual feature anchor',docsSearchIndex.filter(e=>e.kind==='section').length,documents.reduce((n,d)=>n+d.features.length,0))
  check('every search result uses a real canonical page/anchor',docsSearchIndex.every(e=>{const [pathname,anchor]=e.pathname.split('#');const doc=documents.find(d=>pathname==='/docs/'+d.slug);return doc&&(!anchor||doc.features.some(f=>f.anchor===anchor))}))
  check('cross-language voice search uses actual popup anchor',searchDocs('voice messages','ru').matches[0].pathname,'/docs/center#voice_download')
  check('Russian UI title itself searchable within English interface',searchDocs('скачивание голосовых','en').matches[0].pathname,'/docs/center#voice_download')
  check('individual item search maps to containing section',searchDocs('Истории','en').matches[0].pathname,'/docs/hiding#feed')
  check('empty query returns no index dump',searchDocs('   ','ru'),{matches:[],total:0})
  check('unknown query no results',searchDocs('vkify-nosuch-item-314159','en').total,0)
  if (process.env.VKIFY_TEST_INTERACTIONS_ONLY !== '1') for(const width of [320,390,820,1280,1440,1920])for(const lang of ['ru','en'])for(const theme of ['dark','light']){
    const tag=[width,lang,theme].join(' '),{page,context,errors,requests}=await setup({width,lang,theme})
    await go(page,'/docs')
    let measure=await shell(page)
    check(tag+' docs hub aligned with real header',measure.docs,measure.header)
    check(tag+' docs hub no horizontal overflow',measure.overflow,false)
    const hero=await page.evaluate(()=>{const shell=document.querySelector('[data-docs-shell]').getBoundingClientRect(),b=document.querySelector('[data-docs-search-trigger]').getBoundingClientRect(),h=document.querySelector('main h1').getBoundingClientRect();return{aligned:Math.abs(shell.right-parseFloat(getComputedStyle(document.querySelector('[data-docs-shell]')).paddingRight)-b.right)<2,below:b.top>h.bottom,width:b.width}})
    check(tag+' hero search integrated at aligned right edge / mobile stack',hero.aligned&&(width>=1024?hero.width===400:hero.below))
    if(width===1440&&lang==='ru'&&theme==='dark')await capture(page,'docs-landing-wide.png')
    await go(page,'/docs/view#custom_background')
    await anchor(page,'custom_background')
    measure=await shell(page)
    check(tag+' article shell aligned with real header',measure.docs,measure.header)
    check(tag+' readable article width and no platform overflow',measure.article<=780&&!measure.overflow)
    if(width>=1280)console.log('MEASURE',tag,JSON.stringify(measure))
    const visible=await page.$$eval('[data-docs-toc]',nodes=>nodes.filter(n=>n.getBoundingClientRect().width>0).map(n=>n.dataset.docsToc))
    check(tag+' one responsive TOC',visible,[width<1280?'mobile':'desktop'])
    check(tag+' direct anchor highlighted in TOC',true)
    check(tag+' one short extension-search instruction, no per-feature keyboard spam',await page.$eval('[data-docs-article]',e=>e.querySelectorAll('[data-docs-extension-shortcut]').length===1&&(e.innerText.match(/Ctrl\s*\/\s*Cmd\s*\+\s*K/gi)||[]).length===1))
    if(width===1440&&lang==='ru'&&theme==='dark')await capture(page,'docs-article-wide.png')
    if(width===390&&lang==='ru'&&theme==='dark'){
      await page.$eval(mobileToc+' summary',el=>el.focus());await page.keyboard.press('Enter')
      await page.waitForFunction(()=>document.querySelector('[data-docs-toc="mobile"] details').open)
      await capture(page,'docs-mobile-toc.png')
      await page.keyboard.press('Escape')
      check(tag+' Escape closes TOC and retains focus',await page.evaluate(()=>!document.querySelector('[data-docs-toc="mobile"] details').open&&document.activeElement.tagName==='SUMMARY'))
    }
    await link(page,width,'custom_font')
    await anchor(page,'custom_font',{focus:true})
    if(width<1280)check(tag+' TOC collapsed after jump',await page.$eval(mobileToc+' details',e=>!e.open))
    await page.goBack({waitUntil:'networkidle2'})
    await anchor(page,'custom_background')
    check(tag+' Back restores previous anchor and active section',true)
    await go(page,'/docs/lampa#proxy')
    await anchor(page,'proxy')
    measure=await shell(page)
    check(tag+' Lampa full shell starts exactly at header, wide column and readable text',measure.docs.join()===measure.header.join()&&Math.abs(measure.articleLeft-measure.docs[0])<2&&measure.article<=956&&measure.proseBound&&!measure.overflow&&(width<1280||Math.abs(measure.tocLeft-measure.articleRight-32)<2))
    check(tag+' Lampa no duplicate browser navigation or install URL',await page.evaluate(()=>!document.querySelector('main select')&&document.querySelectorAll('[data-docs-lampa-copy]').length===1))
    const copy=await page.$eval('[data-docs-lampa-copy]',el=>{const a=el.querySelector('a').getBoundingClientRect(),b=el.querySelector('button').getBoundingClientRect();return{stack:b.top>=a.bottom,full:b.width>0&&a.width>0,buttonHeight:b.height,text:el.querySelector('a').textContent}})
    check(tag+' Lampa copy panel appropriate responsive layout',copy.stack===(width<640)&&copy.full&&copy.buttonHeight>=44&&copy.text==='https://vkify.ru/plugins/vkify.js')
    await page.$eval('[data-docs-lampa-copy] button',el=>el.focus());await page.keyboard.press('Enter')
    check(tag+' clipboard exact URL',await page.evaluate(()=>window.__copied),'https://vkify.ru/plugins/vkify.js')
    if(width===390&&lang==='ru'&&theme==='dark')await capture(page,'docs-lampa-mobile-copy.png')
    await go(page,'/docs/web-wallpapers#publish-web-wallpaper')
    await anchor(page,'publish-web-wallpaper')
    measure=await shell(page)
    check(tag+' guide aligned left, wide column and readable text',measure.docs.join()===measure.header.join()&&Math.abs(measure.articleLeft-measure.docs[0])<2&&measure.article<=956&&measure.proseBound&&!measure.overflow&&(width<1280||Math.abs(measure.tocLeft-measure.articleRight-32)<2))
    // Query typed only in local React state, no URL or outbound request.
    await go(page,'/docs')
    const query=lang==='ru'?'voice messages':'скачивание голосовых'
    await type(page,query)
    await page.waitForSelector('[data-docs-search] a[href="/docs/center#voice_download"]',{visible:true})
    check(tag+' accessible open dialog and input focused',await page.evaluate(()=>{const d=document.querySelector('[data-docs-palette]'),i=d.querySelector('input');return d.open&&d.hasAttribute('aria-labelledby')&&document.activeElement===i&&i.getAttribute('role')==='combobox'&&!!document.getElementById(i.getAttribute('aria-activedescendant'))}))
    check(tag+' bilingual search result is localized',await page.$eval('[data-docs-search] a[href="/docs/center#voice_download"]',(el,lang)=>lang==='ru'?el.innerText.includes('Скачивание голосовых'):el.innerText.includes('Download voice messages'),lang))
    check(tag+' dialog fully inside viewport',await page.$eval('[data-docs-palette]',e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight}))
    check(tag+' query not in URL, storage, requests or pageview queues',await page.evaluate(q=>!location.href.includes(encodeURIComponent(q))&&location.search===''&&![...Object.values(localStorage),...Object.values(sessionStorage),JSON.stringify(window.dataLayer||[]),JSON.stringify(window.ym?.a||[])].some(value=>String(value).includes(q)),query)&&!requests.some(url=>url.includes(encodeURIComponent(query))))
    check(tag+' recording-sensitive search markup',await page.evaluate(()=>document.querySelector('[data-docs-palette]').classList.contains('ym-hide-content')&&document.querySelector('[data-docs-search] input').classList.contains('ym-disable-keys')&&document.querySelector('[data-docs-search] form').classList.contains('ym-disable-submit')))
    if(width===390&&lang==='en'&&theme==='light')await capture(page,'docs-mobile-search.png')
    if(width===1440&&lang==='ru'&&theme==='dark')await capture(page,'docs-desktop-search.png')
    await page.keyboard.press('Enter')
    await anchor(page,'voice_download',{focus:true})
    check(tag+' search Enter navigates to exact feature without query',await page.evaluate(()=>location.pathname==='/docs/center'&&location.search===''))
    check(tag+' no uncaught application errors',errors,[])
    await context.close()
  }
  const {page,context,errors}=await setup({width:390,lang:'ru',theme:'dark',reduced:false})
  await go(page,'/docs')
  await type(page,'vkify-nosuch-item-314159')
  check('zero results announced',await page.$eval('[data-docs-search] [role=status]',e=>e.innerText.includes('Ничего не найдено')))
  await page.keyboard.press('Escape')
  check('Escape closes palette and restores trigger',await page.evaluate(()=>!document.querySelector('[data-docs-palette]').open&&document.activeElement===document.querySelector('[data-docs-search-trigger]')&&document.querySelector('[data-docs-palette] input').value===''))
  await type(page,'Истории')
  await page.waitForSelector('[data-docs-search] a[href="/docs/hiding#feed"]')
  await page.$eval('[data-docs-search] a[href="/docs/hiding#feed"]',el=>el.focus());await page.keyboard.press('Enter')
  await anchor(page,'feed',{focus:true})
  check('individual item link navigates to containing actual anchor',true)
  await go(page,'/docs/view')
  await page.select('main select','privacy')
  await page.waitForFunction(()=>location.pathname==='/docs/privacy')
  check('mobile section selector navigates',await page.$eval('main select',el=>el.value),'privacy')
  check('other documentation pages do not repeat extension search',await page.$eval('[data-docs-article]',e=>!/Ctrl\s*\/\s*Cmd\s*\+\s*K/i.test(e.innerText)&&!e.querySelector('[data-docs-extension-shortcut]')))
  await go(page,'/docs/lampa')
  await page.evaluate(()=>window.__denyClipboard=true)
  await page.$eval('[data-docs-lampa-copy] button',el=>el.focus());await page.keyboard.press('Enter')
  check('clipboard denial has accessible manual fallback',await page.waitForFunction(()=>[...document.querySelectorAll('main [role=status]')].some(el=>el.innerText.includes('вручную'))).then(()=>true))
  await page.evaluate(()=>window.__denyClipboard=false)
  await page.keyboard.press('Enter')
  check('explicit retry supports copy',await page.evaluate(()=>window.__copied),'https://vkify.ru/plugins/vkify.js')
  await go(page,'/docs/view#custom_background')
  await anchor(page,'custom_background')
  await page.evaluate(()=>document.getElementById('visual_filters').scrollIntoView({block:'start',behavior:'instant'}))
  await page.waitForFunction(()=>[...document.querySelectorAll('[data-docs-toc] a[aria-current="location"]')].some(el=>el.getAttribute('href').endsWith('#visual_filters')))
  check('scroll updates active section without changing incoming hash',new URL(page.url()).hash,'#custom_background')
  await go(page,'/docs/center#widget_stack')
  await anchor(page,'widget_stack')
  await page.$eval(mobileToc+' summary',el=>el.focus());await page.keyboard.press('Enter')
  await page.waitForFunction(()=>{const a=document.querySelector('[data-docs-toc=mobile] a[aria-current=location]'),box=a?.closest('details')?.querySelector('div')?.getBoundingClientRect(),r=a?.getBoundingClientRect();return box&&r&&r.top>=box.top&&r.bottom<=box.bottom})
  check('long mobile TOC reveals current section on open',true)
  await page.keyboard.press('Escape')
  await go(page,'/docs/view#custom_background')
  await anchor(page,'custom_background')
  await type(page,'Фон')
  await page.waitForSelector('[data-docs-search] a[href="/docs/view#custom_background"]')
  await page.$eval('[data-docs-search] a[href="/docs/view#custom_background"]',el=>el.focus())
  await page.keyboard.press('Escape')
  check('Escape from result restores focus and closes search',await page.evaluate(()=>!document.querySelector('[data-docs-palette]').open&&document.activeElement===document.querySelector('[data-docs-search-trigger]')&&document.querySelector('[data-docs-palette] input').value===''))
  await type(page,'Фон')
  await page.waitForSelector('[data-docs-search] a[href="/docs/view#custom_background"]')
  await page.$eval('[data-docs-search] a[href="/docs/view#custom_background"]',el=>el.focus())
  await page.keyboard.press('Enter')
  await anchor(page,'custom_background',{focus:true})
  check('same-anchor result closes search and returns to selected content',await page.$eval(search,el=>el.value),'')
  await page.setViewport({width:1440,height:1000,deviceScaleFactor:1})
  await go(page,'/docs/center#widget_stack')
  await anchor(page,'widget_stack')
  await page.waitForFunction(()=>{const n=document.querySelector('[data-docs-toc=desktop]'),a=n?.querySelector('a[aria-current=location]'),box=n?.getBoundingClientRect(),r=a?.getBoundingClientRect();return box&&r&&r.top>=box.top&&r.bottom<=box.bottom})
  check('long desktop TOC scrolls to active link without moving the article',true)
  await anchor(page,'widget_stack')
  await page.goto(origin+'/docs',{waitUntil:'networkidle2'})
  await page.waitForSelector('[data-docs-shell]')
  await page.keyboard.down('Control');await page.keyboard.press('k');await page.keyboard.up('Control')
  await page.waitForSelector('dialog[data-docs-palette][open]',{visible:true})
  check('Ctrl+K opens palette with initial focus and real quick links',await page.evaluate(()=>document.activeElement===document.querySelector('[data-docs-palette] input')&&document.querySelectorAll('[data-docs-palette] [role=option]').length===4))
  const initial=await page.$eval(search,e=>e.getAttribute('aria-activedescendant'))
  await page.keyboard.press('ArrowDown')
  check('ArrowDown changes active option but retains typing focus',await page.evaluate(initial=>document.activeElement===document.querySelector('[data-docs-palette] input')&&document.activeElement.getAttribute('aria-activedescendant')!==initial&&document.getElementById(document.activeElement.getAttribute('aria-activedescendant')).getAttribute('aria-selected')==='true',initial))
  await page.keyboard.press('ArrowUp')
  check('ArrowUp returns to first selection',await page.$eval(search,e=>e.getAttribute('aria-activedescendant')),initial)
  for(let i=0;i<8;i++){await page.keyboard.press('Tab');check('native modal focus remains within dialog '+i,await page.evaluate(()=>document.querySelector('[data-docs-palette]').contains(document.activeElement)))}
  await page.keyboard.press('Escape')
  // Native keyboard focus loops via browser chrome in some modes; explicit close button remains available.
  await page.waitForFunction(()=>!document.querySelector('[data-docs-palette]').open)
  await go(page,'/docs')
  const timeline=await page.evaluate(async()=>{
    const header=document.querySelector('header'),start=performance.now(),frames=[]
    document.querySelector('main a[href="/docs/browser"]').click()
    while(performance.now()-start<500){await new Promise(r=>requestAnimationFrame(r));const e=document.querySelector('[data-docs-content]'),article=document.querySelector('[data-docs-article]');frames.push({ms:Math.round(performance.now()-start),shell:!!document.querySelector('[data-docs-shell]')?.offsetHeight,header:header===document.querySelector('header'),article:!!article?.offsetHeight,opacity:e?Number(getComputedStyle(e).opacity):null,animation:e?getComputedStyle(e).animationName:null})}
    return frames
  })
  check('cold internal navigation never hides docs shell or remounts global header',timeline.every(f=>f.shell&&f.header))
  console.log('FIRST_TRANSITION_FRAMES',JSON.stringify(timeline.slice(0,6)))
  const firstTwoFramesRendered = timeline.slice(0,2).some(f=>f.article)
  if(!firstTwoFramesRendered)console.warn('TIMING_ASSERTION_PENDING: new article not present in first two animation frames; continue remaining independent checks')
  console.log('TRANSITION_FRAMES',JSON.stringify(timeline.filter((f,i)=>i===0||i===timeline.length-1||i%12===0)))
  check('180ms purposeful fade starts visible and settles opaque',timeline.some(f=>f.opacity>=.68&&f.opacity<.99&&f.animation==='docs-content-in')&&timeline.at(-1).opacity===1)
  await page.waitForSelector('main aside a[href="/docs/hiding"]',{visible:true})
  const quick=await page.evaluate(async()=>{
    const sidebar=document.querySelector('main aside'),header=document.querySelector('header'),history=window.history.length;
    sidebar.querySelector('a[href="/docs/hiding"]').click()
    await new Promise(r=>requestAnimationFrame(r))
    const same=sidebar===document.querySelector('main aside')
    sidebar.querySelector('a[href="/docs/center"]').click()
    await new Promise(r=>requestAnimationFrame(r))
    sidebar.querySelector('a[href="/docs/view"]').click()
    await new Promise(r=>requestAnimationFrame(r))
    return{same,header:header===document.querySelector('header'),path:location.pathname,history:window.history.length-history,shell:!!document.querySelector('[data-docs-shell]')?.offsetHeight}
  })
  check('rapid route changes keep sidebar and header and no artificial delay',quick.same&&quick.header&&quick.shell&&quick.path==='/docs/view'&&quick.history===3)
  await page.goBack({waitUntil:'networkidle2'})
  check('Back after rapid navigation returns to prior page',new URL(page.url()).pathname,'/docs/center')
  await go(page,'/docs/view#clock_enabled')
  await anchor(page,'clock_enabled')
  const anchorTimeline=await page.evaluate(async()=>{
    const start=scrollY,frames=[]
    document.querySelector('[data-docs-toc=desktop] a[href$="#display_mode"]').click()
    for(let i=0;i<40;i++){await new Promise(r=>requestAnimationFrame(r));frames.push(Math.round(scrollY))}
    return{start,frames}
  })
  await anchor(page,'display_mode')
  check('near anchor moves across multiple frames rather than single jump',new Set(anchorTimeline.frames).size>3)
  console.log('ANCHOR_FRAMES',JSON.stringify(anchorTimeline))
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}])
  await page.evaluate(()=>document.querySelector('main aside a[href="/docs/hiding"]').click())
  await page.waitForFunction(()=>location.pathname==='/docs/hiding')
  check('reduced motion disables docs route animation',await page.$eval('[data-docs-content]',e=>getComputedStyle(e).animationName),'none')
  check('every rendered screenshot has intrinsic dimensions',await page.$$eval('[data-docs-article] figure img',imgs=>imgs.every(i=>Number(i.getAttribute('width'))>0&&Number(i.getAttribute('height'))>0)))
  check('motion-enabled navigation also has no uncaught errors',errors,[])

  await context.close()
  // Keep the original strict frame assertion, but run the remaining independent regressions first.
  check('new article is rendered within first two animation frames',firstTwoFramesRendered)
  console.log('TOTAL '+count+' passed')
}finally{await browser.close()}
