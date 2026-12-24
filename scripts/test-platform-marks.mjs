
import fs from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
import puppeteer from 'puppeteer'
import { platformMarks, desktopPlatformIds, androidAttribution } from '../src/data/platformMarks.js'
import { DOCS } from '../src/data/docs.js'
import { manualDocsAccess } from '../src/data/docsManualAccess.js'
const dir=path.resolve(process.argv[2]||'dist')
const shots=process.env.VKIFY_TEST_SCREENSHOTS
if(shots)await fs.mkdir(shots,{recursive:true})
const origin='http://127.0.0.1:49199',mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'}
let count=0
function check(name,actual,expected=true){assert.deepEqual(actual,expected,name);count++;console.log('PASS',name)}
const browser=await puppeteer.launch({headless:true,
  ...(process.env.VKIFY_TEST_CHROME?{executablePath:process.env.VKIFY_TEST_CHROME}:{}),
  args:['--disable-background-networking','--disable-sync','--no-first-run','--disable-extensions','--host-resolver-rules=MAP * ~NOTFOUND']
})
async function setup({width,lang,theme}){
  const context=await browser.createBrowserContext(),page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.setViewport({width,height:width>=820?1000:844,deviceScaleFactor:1,isMobile:width<=390,hasTouch:width<=390})
  if(width<=390)await page.setUserAgent('Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Mobile Safari/537.36')
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}])
  await page.evaluateOnNewDocument((lang,theme)=>{if(window!==window.top)return;localStorage.setItem('vkify-lang',lang);localStorage.setItem('vkify-theme',theme)},lang,theme)
  await page.setRequestInterception(true)
  page.on('request',async request=>{
    try{const u=new URL(request.url());if(u.protocol==='data:')return request.continue();if(u.origin!==origin||request.method()!=='GET')return request.abort();
      let f=path.resolve(dir,'.'+decodeURIComponent(u.pathname));if(f!==dir&&!f.startsWith(dir+path.sep))return request.abort()
      if(request.isNavigationRequest()&&!path.extname(u.pathname))f=path.join(dir,'index.html')
      await request.respond({contentType:mime[path.extname(f)]||'application/octet-stream',body:await fs.readFile(f)})
    }catch{if(!request.isInterceptResolutionHandled())await request.abort().catch(()=>{})}
  })
  return {page,context,errors}
}
async function go(page,url){ await page.goto(origin+url,{waitUntil:'networkidle2'}); await page.waitForSelector('main [data-product-mark]') }
async function capture(page,name){if(shots){await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:path.join(shots,name)})}}
async function inspectMarks(page,selector='main [data-product-mark]'){
  return page.$$eval(selector,async nodes=>{
    const visible=nodes.filter(n=>n.offsetWidth&&n.offsetHeight)
    await Promise.all(visible.flatMap(n=>[...n.querySelectorAll('img[data-platform-logo]')].map(img=>img.decode())))
    const results=visible.map(n=>{
      const r=n.getBoundingClientRect(),imgs=[...n.querySelectorAll('[data-platform-logo]')],marks=imgs.map(i=>i.dataset.platformLogo),bounds=imgs.every(i=>{const b=i.getBoundingClientRect();return i.naturalWidth>0&&i.src.startsWith(location.origin+'/products/platforms/')&&b.width>=12&&b.height>=6&&b.left>=r.left-1&&b.right<=r.right+1&&b.top>=r.top-1&&b.bottom<=r.bottom+1})
      return {id:n.dataset.productMark,marks,bounds,tv:!!n.querySelector('[data-platform-tv-label]'),aria:n.getAttribute('aria-label')}
    })
    return {results,valid:results.every(r=>r.bounds&&(r.id==='desktop'?r.marks.join(',')==='windows,macos,linux'&&r.aria==='Windows, macOS, Linux':r.id==='android'||r.id==='android-tv'?r.marks.join(',')==='android'&&r.tv===(r.id==='android-tv'):!r.marks.length))}
  })
}
async function verify(page,tag,ids,selector){
  const result=await inspectMarks(page,selector)
  check(tag+' actual local platform assets, dimensions and no clipped mark',result.valid)
  check(tag+' required graphical identities present',ids.every(id=>result.results.some(mark=>mark.id===id)))
}
async function verifyPlainArtwork(page,tag,selector,expected){
  const result=await page.$$eval(selector,nodes=>nodes.map(art=>{const field=art.querySelector('.platform-artwork-field'),device=field?.querySelector('.platform-artwork-device'),screen=device?.querySelector('.platform-artwork-screen');if(!field||!device||!screen)return false;const a=art.getBoundingClientRect(),b=screen.getBoundingClientRect();return field.children.length===1&&field.firstElementChild===device&&getComputedStyle(art).backgroundImage==='none'&&getComputedStyle(field).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(field).backgroundImage==='none'&&Math.abs((b.left+b.right-a.left-a.right)/2)<1.5&&b.width>20&&b.height>20&&b.top>=a.top-1&&b.bottom<=a.bottom+1}));
  check(tag+' clean flat stage, centered device and no decorative siblings',result.length===expected&&result.every(Boolean))
}
try{
  check('one desktop mark contracts the exact three platform assets',desktopPlatformIds,['windows','macos','linux'])
  for(const [id,asset] of Object.entries(platformMarks)){
    const svg=await fs.readFile(path.join(dir,asset.src.slice(1)),'utf8')
    check(id+' local svg is not externally loading resources',/<svg\b/.test(svg)&&!/<script\b|<foreignObject\b|\son[a-z]+\s*=|(?:href|src)\s*=\s*["'](?!#)[^"']/i.test(svg))
  }
  for(const id of ['android','android-tv','desktop','ecosystem']){const png=await fs.readFile(path.join(dir,'og/products/'+id+'.png'));check(id+' preserved 1200x630 social preview', [png.readUInt32BE(16),png.readUInt32BE(20)],[1200,630])}
  check('manual access text keeps meaningful operational requirement',manualDocsAccess('Ctrl/Cmd + K → “Ads” → “Keyword filter” (needs the DOM filter on).'),'“Ads” → “Keyword filter” (needs the DOM filter on).')
  check('manual access text preserves menu path and removes search suggestion',manualDocsAccess('Ctrl/Cmd + K → «Часы» или вкладка «Вид» → «Часы».'),'вкладка «Вид» → «Часы».')
  check('pure repeated shortcut removed',manualDocsAccess('Ctrl/Cmd + K → “Font”.'),'')
  for(const lang of ['ru','en'])for(const doc of DOCS)for(const feature of doc.features)assert(!/Ctrl\s*\/\s*Cmd\s*\+\s*K/i.test(manualDocsAccess(feature[lang]?.access)), 'Remaining repeated shortcut '+doc.slug+'/'+feature.anchor)
  check('all original RU/EN feature metadata remains available and does not render repeat shortcuts',true)
  if(process.env.VKIFY_TEST_ROADMAP_ONLY==='1'){
    for(const width of [320,390,820,1280,1440,1920])for(const lang of ['ru','en'])for(const theme of ['dark','light']){
      const tag=[width,lang,theme].join(' '),{page,context}=await setup({width,lang,theme});await go(page,'/');
      await verify(page,tag+' final roadmap',['android','android-tv','desktop'],'#roadmap [data-product-mark]');
      await verifyPlainArtwork(page,tag+' roadmap','#roadmap [data-platform-artwork]',3);
      await page.$eval('#roadmap',e=>e.scrollIntoView({block:'start',behavior:'instant'}));
      if(width>=1024)check(tag+' aligned roadmap heading row',await page.$$eval('#roadmap h3',nodes=>new Set(nodes.map(e=>Math.round(e.getBoundingClientRect().top))).size===1));
      if([390,1440].includes(width)&&lang==='ru') {await capture(page,'roadmap-clean-'+width+'-'+theme+'.png');for(const id of ['android','android-tv','desktop']){await go(page,'/'+id);await verifyPlainArtwork(page,tag+' '+id+' hero','.platform-device-hero [data-platform-artwork]',1);await verify(page,tag+' '+id+' hero mark',[id],'.platform-device-hero [data-product-mark]');if(width===1440&&theme==='dark')await capture(page,'platform-clean-'+id+'.png')}}
      if(width===320&&lang==='en'&&theme==='light'){await go(page,'/docs');await page.$eval('main a[href="/docs/android"]',e=>window.scrollTo({top:e.getBoundingClientRect().top+scrollY-108,behavior:'instant'}));await capture(page,'docs-platform-marks-mobile.png')}
      await context.close();
    }
    console.log('TOTAL '+count+' targeted platform marks checks');
  }else for(const width of [320,390,820,1280,1440,1920])for(const lang of ['ru','en'])for(const theme of ['dark','light']){
    const tag=[width,lang,theme].join(' '),{page,context,errors}=await setup({width,lang,theme})
    await go(page,'/docs')
    await verify(page,tag+' docs directory',['android','android-tv','desktop'])
    check(tag+' directory no overflow',await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
    check(tag+' directory mark, label and arrow stay within card',await page.$$eval('main a[href="/docs/android"],main a[href="/docs/android-tv"],main a[href="/docs/desktop"]',links=>links.every(a=>{let b=a.getBoundingClientRect();return [...a.children].every(child=>{const r=child.getBoundingClientRect();return r.left>=b.left&&r.right<=b.right+1})&&a.scrollWidth<=a.clientWidth+1&&b.height>=44})))
    if(width===1440&&lang==='ru'&&theme==='dark')await capture(page,'docs-platform-marks-desktop.png')
    if(width===320&&lang==='en'&&theme==='light'){await page.$eval('main a[href="/docs/android"]',e=>e.scrollIntoView({block:'start',behavior:'instant'}));await capture(page,'docs-platform-marks-mobile.png')}
    check(tag+' Google attribution is visible text and local source notice exists',await page.evaluate(text=>document.querySelector('footer')?.innerText.includes(text)&&!!document.querySelector('footer a[href="/products/platforms/NOTICE.md"]'),androidAttribution))
    await go(page,'/docs/lampa')
    await verify(page,tag+' docs platform nav',['android','android-tv','desktop'])
    check(tag+' no-left-column layout uses true left edge',await page.evaluate(()=>{let s=document.querySelector('[data-docs-shell]'),a=document.querySelector('[data-docs-article]');return Math.abs(a.getBoundingClientRect().left-(s.getBoundingClientRect().left+parseFloat(getComputedStyle(s).paddingLeft)))<2&&document.documentElement.scrollWidth===innerWidth}))
    if(width===1440&&lang==='ru'&&theme==='dark')await capture(page,'docs-lampa-wide-no-phantom.png')
    await go(page,'/')
    await verify(page,tag+' roadmap',['android','android-tv','desktop'],'#roadmap [data-product-mark]')
    await verifyPlainArtwork(page,tag+' roadmap','#roadmap [data-platform-artwork]',3)
    check(tag+' roadmap uses coherent flat device illustrations',await page.$$eval('#roadmap [data-platform-artwork]',nodes=>{const heights=nodes.map(e=>Math.round(e.getBoundingClientRect().height));return new Set(heights).size===1&&nodes.length===3&&nodes.every(n=>{const a=n.getBoundingClientRect(),b=n.querySelector('.platform-artwork-screen').getBoundingClientRect();return b.left>=a.left&&b.right<=a.right&&b.top>=a.top&&b.bottom<=a.bottom+1})}));
    if(width===390&&lang==='ru'&&theme==='dark'){await page.$eval('#roadmap',e=>e.scrollIntoView({block:'start',behavior:'instant'}));await capture(page,'home-roadmap-mobile.png')}
    check(tag+' home no new horizontal overflow beyond verified 320px baseline',await page.evaluate(width=>document.documentElement.scrollWidth<=innerWidth+(width===320?8:0),width))
    if(width===1440&&lang==='ru'&&theme==='dark'){
      await page.$eval('#roadmap',e=>e.scrollIntoView({block:'start',behavior:'instant'}));await capture(page,'home-roadmap-platforms.png')
    }
    const menu=width>=1280?'header button[aria-controls="products-menu"]':'header button[aria-label="'+(lang==='ru'?'Меню':'Menu')+'"]'
    await page.$eval(menu,e=>e.focus());await page.keyboard.press('Enter')
    const menuMarks=width>=1280?'#products-menu [data-product-mark]':'a[href="/desktop"][class*="justify-between"] [data-product-mark]'
    await page.waitForSelector(menuMarks,{visible:true})
    if(width>=1280){
      await verify(page,tag+' desktop products menu',['android','android-tv','desktop'],menuMarks)
      check(tag+' same optical slot and aligned menu labels',await page.$$eval('#products-menu [role=menuitem]',items=>{const markWidths=items.map(a=>Math.round(a.querySelector('[data-product-mark]').getBoundingClientRect().width)),labels=items.map(a=>Math.round(a.children[1].getBoundingClientRect().left));return new Set(markWidths).size===1&&new Set(labels).size===1&&items.length===5}));
      if(width===1440&&lang==='ru'&&theme==='dark')await capture(page,'products-menu-aligned.png');
      if(width===1440&&lang==='en'&&theme==='light')await capture(page,'products-menu-aligned-light.png');
    }
    else {
      await verify(page,tag+' mobile products menu',['desktop'],menuMarks)
      check(tag+' mobile menu includes both Android identities',await page.$$eval('a[class*="justify-between"] [data-product-mark]',els=>['android','android-tv'].every(id=>els.some(el=>el.dataset.productMark===id))))
    }
    await go(page,'/desktop')
    await verify(page,tag+' desktop product branding',['desktop'])
    if(width===1440&&lang==='en'&&theme==='light')await capture(page,'desktop-three-platform-marks.png')
    check(tag+' desktop product no clip or overflow',await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
    await go(page,'/android-tv')
    await verify(page,tag+' Android TV product',['android-tv','desktop'])
    await go(page,'/android')
    await verify(page,tag+' Android product',['android','desktop'])
    check(tag+' products no runtime errors',errors,[])
    await context.close()
  }
  if(process.env.VKIFY_TEST_ROADMAP_ONLY!=='1') for(const lang of ['ru','en']){
    const {page,context}=await setup({width:1440,lang,theme:'dark'})
    for(const doc of DOCS){
      await go(page,'/docs/'+doc.slug)
      const data=await page.$eval('[data-docs-article]',e=>({shortcut:(e.innerText.match(/Ctrl\s*\/\s*Cmd\s*\+\s*K/gi)||[]).length,box:e.querySelectorAll('[data-docs-extension-shortcut]').length,old:e.innerText.includes('Быстрый доступ к любой функции')||e.innerText.includes('Quick access to any feature')}))
      check(lang+'/'+doc.slug+' only View intro explains extension shortcut once',data,{shortcut:doc.slug==='view'?1:0,box:doc.slug==='view'?1:0,old:false})
    }
    await context.close()
  }
  console.log('TOTAL '+count+' platform marks checks')
}finally{await browser.close()}
