import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import vm from 'node:vm'
import puppeteer from 'puppeteer'

// Exercise the actual prepaint gate, independently of the React runtime.
const [target='dist', baseline]=process.argv.slice(2)
const dir=path.resolve(target), oldDir=baseline && path.resolve(baseline)
const shots=process.env.VKIFY_SEASON_SHOTS, report=process.env.VKIFY_SEASON_REPORT
const origin='http://127.0.0.1:49197', wait=ms=>new Promise(r=>setTimeout(r,ms))
let count=0; const records=[]
function check(label,pass){assert(pass,label);count++;console.log('PASS '+label)}
const source=await fs.readFile('index.html','utf8')
const gate=source.match(/<script id="vkify-season">([\s\S]*?)<\/script>/)?.[1];assert(gate)
function fakeClock(date,disabled=false){
 let now=Date.parse(date), active, timer, subscriptions={}
 const context={Date:{parse:Date.parse,now:()=>now},document:{documentElement:{toggleAttribute(key,flag){assert.equal(key,'data-new-year');active=flag}},hidden:false,addEventListener(k,f){subscriptions[k]=f}},window:{addEventListener(k,f){subscriptions[k]=f}},setTimeout(f,delay){timer={f,delay};return 1},clearTimeout(){timer=undefined}}
 vm.runInNewContext(disabled?gate.replace('enabled: true','enabled: false'):gate,context)
 return {get active(){return active},get delay(){return timer?.delay},jump(value){now=Date.parse(value);subscriptions.pageshow()},expire(){now+=timer.delay;timer.f()},show(){subscriptions.visibilitychange()}}
}
const before='2026-12-19T23:59:59.999+03:00', start='2026-12-20T00:00:00+03:00', inSeason='2026-12-24T12:00:00+03:00', eve='2027-01-14T23:59:59.999+03:00', end='2027-01-15T00:00:00+03:00'
for(const [date,expected] of [[before,false],[start,true],[inSeason,true],['2027-01-01T00:00:00+03:00',true],[eve,true],[end,false],['2027-12-24T00:00:00+03:00',false]])check(date+' correct Moscow calendar boundary',fakeClock(date).active===expected)
let clock=fakeClock(before);check('preseason one boundary timer',clock.delay===1);clock.expire();check('already-open tab enables at boundary',clock.active)
clock.jump(eve);check('tab return rechecks expiry',clock.active&&clock.delay===1);clock.expire();check('already-open tab disables exactly on expiry; no later timer',!clock.active&&clock.delay===undefined)
clock=fakeClock(inSeason,true);check('single emergency switch disables all decoration',!clock.active&&clock.delay===undefined)
clock=fakeClock('2026-01-01T00:00:00+03:00');check('distant future timer capped safely',!clock.active&&clock.delay===2147483647)
async function snapshots(directory){
 const files=[]
 for(const item of await fs.readdir(directory,{withFileTypes:true})){
  const file=path.join(directory,item.name)
  if(item.isDirectory())files.push(...await snapshots(file))
  else if(item.name==='index.html'){const html=await fs.readFile(file,'utf8');if(html.includes('data-vkify-snapshot='))files.push([file,html])}
 }
 return files
}
const allSnapshots=await snapshots(dir)
check('all 145 canonical production snapshots present',allSnapshots.length===145)
for(const [file,html] of allSnapshots){
 check(path.relative(dir,file)+' snapshot has gate but no baked seasonal attribute',html.includes('id="vkify-season"')&&!/<html\b[^>]*\bdata-new-year\b/i.test(html)&&html.includes('data-vkify-snapshot'))
 check(path.relative(dir,file)+' exactly one shared decorative layer', [...html.matchAll(/class="season-snow"/g)].length===1)
}
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2'}
const browser=await puppeteer.launch({headless:true,...(process.env.VKIFY_TEST_CHROME?{executablePath:process.env.VKIFY_TEST_CHROME}:{}),args:['--disable-background-networking','--disable-sync','--no-first-run','--disable-extensions','--host-resolver-rules=MAP * ~NOTFOUND']})
async function setup({width,lang,theme,reduced,date=inSeason,base=dir}){
 const context=await browser.createBrowserContext(), page=await context.newPage(), errors=[], requests=new Set
 let releaseScripts; const scriptsGate=new Promise(resolve=>{releaseScripts=resolve})
 page.on('pageerror',e=>errors.push(e.message))
 await page.setViewport({width,height:width>=820?1000:844,deviceScaleFactor:1,isMobile:width<=390,hasTouch:width<=390})
 await page.emulateMediaFeatures([{name:'prefers-color-scheme',value:theme},{name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'}])
 if(width<=390)await page.setUserAgent('Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36')
 await page.evaluateOnNewDocument(({lang,theme,date})=>{
  localStorage.setItem('vkify-lang',lang);localStorage.setItem('vkify-theme',theme)
  const real=Date.now.bind(Date), begin=real()
  let offset=Date.parse(date)
  Date.now=()=>offset+(real()-begin)
  window.__seasonDate=value=>{offset=Date.parse(value)-(real()-begin);dispatchEvent(new PageTransitionEvent('pageshow'))}
  const perf=window.__seasonPerf={cls:0,frames:[],longtasks:[]}
  try{new PerformanceObserver(list=>{for(const entry of list.getEntries())if(!entry.hadRecentInput)perf.cls+=entry.value}).observe({type:'layout-shift',buffered:true})}catch{}
  try{new PerformanceObserver(list=>{for(const entry of list.getEntries())perf.longtasks.push(entry.duration)}).observe({type:'longtask',buffered:true})}catch{}
  const capture=()=>{const root=document.querySelector('#root');if(root?.querySelector('h1')){const snow=root.querySelector('.season-snow');perf.frames.push({snapshot:root.hasAttribute('data-vkify-snapshot'),active:document.documentElement.hasAttribute('data-new-year'),snowPainted:!!snow&&getComputedStyle(snow,'::before').content==='""'})}if(!root?.hasAttribute('data-vkify-mounted'))requestAnimationFrame(capture)}
  requestAnimationFrame(capture)
 },{lang,theme,date})
 await page.setRequestInterception(true)
 page.on('request',async req=>{try{
   const url=new URL(req.url())
   if(url.protocol==='data:')return req.continue()
   if(url.origin!==origin)return req.abort()
   requests.add(url.pathname)
   let file=path.resolve(base,'.'+decodeURIComponent(url.pathname))
   if(file!==base&&!file.startsWith(base+path.sep))return req.abort()
   const stat=await fs.stat(file).catch(()=>null)
   let status=200
   if(stat?.isDirectory())file=path.join(file,'index.html')
   else if(!stat&&req.isNavigationRequest()){file=path.join(base,'404.html');status=404}
   if(path.extname(file)==='.js')await scriptsGate
   return req.respond({status,contentType:mime[path.extname(file)]||'application/octet-stream',body:await fs.readFile(file)})
 }catch{if(!req.isInterceptResolutionHandled())await req.abort().catch(()=>{})}})
 return {context,page,errors,requests,async go(route){const navigation=page.goto(origin+route,{waitUntil:'domcontentloaded'}).catch(error=>{if(!/ERR_ABORTED/.test(String(error)))throw error});
  try{await page.waitForSelector('#root[data-vkify-snapshot] main h1',{timeout:20000});await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))}finally{releaseScripts()}
  await navigation;await page.waitForSelector('#root[data-vkify-mounted=true] main h1',{timeout:20000});await page.evaluate(()=>document.fonts.ready);await wait(reduced?110:950)}}
}

const state=()=>{const q=s=>document.querySelector(s),box=e=>{if(!e)return null;const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height].map(n=>Math.round(n*10)/10)},pseudo=(e,p)=>{if(!e)return null;const s=getComputedStyle(e,p);return{content:s.content,position:s.position,pointer:s.pointerEvents,animation:s.animationName,duration:s.animationDuration,iterations:s.animationIterationCount,opacity:Number(s.opacity),transform:s.transform,mask:s.maskImage,maskRepeat:s.maskRepeat,maskSize:s.maskSize}}
 const brand=q('header nav a[href="/"]'), snow=q('main .season-snow'), heading=q('main h1'),logo=brand?.querySelector('svg')
 const surface=snow?{display:getComputedStyle(snow).display,pointer:getComputedStyle(snow).pointerEvents,position:getComputedStyle(snow).position,hidden:snow.getAttribute('aria-hidden'),box:box(snow)}:null
 return {season:document.documentElement.hasAttribute('data-new-year'),snowCount:document.querySelectorAll('.season-snow').length,surface,snowBefore:pseudo(snow,'::before'),snowAfter:pseudo(snow,'::after'),hat:document.querySelectorAll('.season-brand').length,logo:logo?.outerHTML,heading:heading?.innerText,geometry:[box(q('header')),box(brand),box(logo),box(snow?.parentElement),box(heading)],maxWidth:document.documentElement.scrollWidth,width:innerWidth,perf:structuredClone(window.__seasonPerf),dom:document.querySelectorAll('#root *').length,toggles:[...document.querySelectorAll('header button')].map(e=>[e.getAttribute('aria-label'),box(e)])}
}
async function capture(page,file){if(!shots)return;await fs.mkdir(shots,{recursive:true});await page.screenshot({path:path.join(shots,file+'.png')})}
const cases=[];for(const width of [320,390,820,1280,1440,1920])for(const lang of ['ru','en'])for(const theme of ['dark','light'])cases.push({width,lang,theme,reduced:lang==='en',route:'/'})
for(const width of [390,1440])for(const lang of ['ru','en'])for(const theme of ['dark','light'])cases.push({width,lang,theme,reduced:lang==='en',route:'/browser'})
for(const route of ['/docs','/docs/browser','/docs/lampa','/docs/android','/docs/android-tv','/docs/desktop','/docs/web-wallpapers','/privacy','/terms','/news','/news/vkify-lampa-launch','/welcome','/uninstall','/themes','/themes/dracula','/theme/','/android','/android-tv','/desktop','/lampa','/firefox','/browser/changelog','/browser/changelog/2.4.0','/not-found-season-probe?fixture=1#missing']){
 cases.push({width:390,lang:'ru',theme:'dark',reduced:false,route})
 cases.push({width:1440,lang:'en',theme:'light',reduced:true,route})
}
cases.push({width:1440,lang:'en',theme:'light',reduced:true,route:'/',date:end})
cases.push({width:390,lang:'ru',theme:'dark',reduced:true,route:'/browser',date:'2026-12-19T12:00:00+03:00'})
cases.push({width:390,lang:'en',theme:'light',reduced:true,route:'/docs/lampa',date:end})
cases.push({width:1440,lang:'ru',theme:'dark',reduced:true,route:'/news/vkify-lampa-launch',date:'2026-12-19T12:00:00+03:00'})
async function work(){while(cases.length){const cfg=cases.shift(),tag=[cfg.route,cfg.width,cfg.lang,cfg.theme,cfg.reduced?'reduce':'normal',cfg.date||'season'].join(' '),p=await setup(cfg)
 try{await p.go(cfg.route);const a=await p.page.evaluate(state),active=!cfg.date
  check(tag+' correct mounted seasonal visibility',a.season===active)
  check(tag+' no stale season frame before React mounts',a.perf.frames.length>0&&a.perf.frames.some(f=>f.snapshot)&&a.perf.frames.every(f=>f.active===active)&&a.perf.frames.filter(f=>f.snapshot).every(f=>!f.snowPainted))
  check(tag+' no horizontal overflow or runtime errors',a.maxWidth<=a.width&&p.errors.length===0)

  const expectedVisible=active
  check(tag+' original logo untouched and exactly one shared seasonal layer',a.hat===0&&a.snowCount===1&&!!a.surface)
  check(tag+' visible only in season, exclusively noninteractive viewport top',expectedVisible?a.surface.display==='block'&&a.surface.position==='fixed'&&a.surface.pointer==='none'&&a.surface.hidden==='true'&&a.surface.box[0]>=-.5&&a.surface.box[1]===0&&a.surface.box[0]+a.surface.box[2]<=a.width+.5:a.surface.display==='none')
  check(tag+' two original vector layers, seamless continuous snow or static reduced motion',!expectedVisible||[a.snowBefore,a.snowAfter].every(s=>s.content==='""'&&s.pointer==='none'&&s.mask.includes('data:image/svg+xml')&&s.maskRepeat==='repeat'&&s.maskSize===(cfg.width<640?'590px 124px':'760px 160px')&&(cfg.reduced?s.animation==='none'&&s.opacity===.48:s.animation==='seasonal-flurry'&&['10s','14s'].includes(s.duration)&&s.iterations==='infinite'&&s.opacity>=.68)))
  if(active&&([390,1440].includes(cfg.width))&&['/','/browser','/docs/lampa','/news','/themes/dracula','/android-tv'].includes(cfg.route)&&((cfg.lang==='ru'&&cfg.theme==='dark')||(cfg.lang==='en'&&cfg.theme==='light')))await capture(p.page,['flurry',cfg.route.slice(1).replaceAll('/','-')||'home',cfg.width,cfg.lang,cfg.theme].join('-'))
  const prevRequests=p.requests.size
  await p.page.evaluate(end=>window.__seasonDate(end),active?end:inSeason);await wait(60)
  const b=await p.page.evaluate(state)
  check(tag+' in-place boundary does not change content, geometry or DOM',b.season!==a.season&&b.heading===a.heading&&b.logo===a.logo&&JSON.stringify(b.geometry)===JSON.stringify(a.geometry)&&b.dom===a.dom&&JSON.stringify(b.toggles)===JSON.stringify(a.toggles))
  check(tag+' automatic switch adds no local asset requests',p.requests.size===prevRequests)
  check(tag+' in-place boundary adds no layout shift',Math.abs(b.perf.cls-a.perf.cls)<0.0001)
  records.push({...cfg,a,b,requestCount:p.requests.size})
 }finally{await p.context.close()}}}
try{
 await Promise.all(Array.from({length:3},()=>work()))

 const mobile=await setup({width:390,lang:'ru',theme:'dark',reduced:true});try{await mobile.go('/');const {page}=mobile;await page.$eval('header button[aria-controls="mobile-navigation"]',e=>e.focus());await page.keyboard.press('Enter');await page.waitForSelector('#mobile-navigation[open] a[href="/"] svg');check('keyboard opens mobile menu with original logo, no decorative overlay',await page.$eval('#mobile-navigation',e=>!e.querySelector('.season-snow,.season-brand')));await capture(page,'flurry-mobile-menu');await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('#mobile-navigation').open);check('Escape restores mobile menu focus',await page.$eval('header button[aria-controls="mobile-navigation"]',e=>document.activeElement===e))}finally{await mobile.context.close()}
 const readAnimation=()=>{const snow=document.querySelector('.season-snow');return snow.getAnimations({subtree:true}).filter(a=>a.animationName==='seasonal-flurry').map(a=>({time:a.currentTime,duration:a.effect.getTiming().duration,state:a.playState}))}
 const motionCheck=async width=>{
  const motion=await setup({width,lang:'ru',theme:'dark',reduced:false})
  try{
   await motion.go('/');const {page}=motion,first=await page.evaluate(state)
   await capture(page,'flurry-'+width+'-frame-1')
   await wait(850)
   const second=await page.evaluate(state)
   check(width+' actual snowfall translates downward over time',first.snowBefore.opacity>=.68&&second.snowBefore.opacity>=.68&&first.snowBefore.transform!==second.snowBefore.transform)
   await page.waitForFunction(()=>{const e=document.querySelector('.season-snow'),a=e.getAnimations({subtree:true}).filter(a=>a.animationName==='seasonal-flurry');return a.length===2&&a.every(x=>x.playState==='running'&&x.currentTime>5000)&&['::before','::after'].every(s=>Number(getComputedStyle(e,s).opacity)>=.68)},{timeout:10000})
   check(width+' snow still visible and running after the old 4.8s expiry',true)
   await page.waitForFunction(()=>{const e=document.querySelector('.season-snow'),a=e.getAnimations({subtree:true}).filter(a=>a.animationName==='seasonal-flurry');return a.length===2&&a.every(x=>x.playState==='running'&&x.currentTime>2*x.effect.getTiming().duration+100)&&['::before','::after'].every(s=>Number(getComputedStyle(e,s).opacity)>=.68)},{timeout:35000})
   const later=await page.evaluate(readAnimation)
   check(width+' both CSS layers still run after two actual cycles',later.length===2&&later.every(a=>a.state==='running'&&a.time>2*a.duration))
   await capture(page,'flurry-'+width+'-two-cycles')
   const seams=await page.evaluate(async ()=>{
    const e=document.querySelector('.season-snow'),animations=e.getAnimations({subtree:true}).filter(a=>a.animationName==='seasonal-flurry').sort((a,b)=>a.effect.getTiming().duration-b.effect.getTiming().duration)
    const result=[]
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
    for(const [i,a] of animations.entries()){
     a.pause();await a.ready;const duration=a.effect.getTiming().duration,pseudo=i?'::after':'::before'
     const read=()=>{const s=getComputedStyle(e,pseudo);return{y:new DOMMatrixReadOnly(s.transform).m42,opacity:Number(s.opacity),tile:parseFloat(s.maskSize.split(' ')[1]),repeat:s.maskRepeat}}
     a.currentTime=duration-16;await frame();const before=read()
     a.currentTime=duration+16;await frame();const after=read()
     result.push({before,after,duration})
     a.play()
    }
    return result
   })
   check(width+' both mask tiles wrap seamlessly without an opacity gap',seams.length===2&&seams.every(({before:b,after:a,duration:d})=>b.repeat==='repeat'&&a.repeat==='repeat'&&b.tile===a.tile&&b.opacity===a.opacity&&a.opacity>=.68&&Math.abs((b.tile-b.y)+a.y-32*b.tile/d)<.25))
  }finally{await motion.context.close()}
 }
 await Promise.all([390,1440].map(motionCheck))

 // Actual link clicks and Back, retaining the same DOM layer and running CSS
 // animations, including while a lazy route resolves and on same-page anchors.
 const spa=await setup({width:1440,lang:'ru',theme:'dark',reduced:false});try{
   await spa.go('/');const {page}=spa
   await page.waitForFunction(()=>document.querySelector('.season-snow').getAnimations({subtree:true}).filter(a=>a.animationName==='seasonal-flurry').length===2)
   await page.evaluate(()=>{window.__snowDocumentToken='same-document';window.__sharedSnow=document.querySelector('.season-snow');window.__sharedSnowAnimations=window.__sharedSnow.getAnimations({subtree:true}).filter(a=>a.animationName==='seasonal-flurry')})
   const nav=async(target,action)=>{
     const oldHeading=await page.$eval('main h1',e=>e.innerText)
     const oldTimings=await page.evaluate(readAnimation)
     await action()
     await page.waitForFunction((path,heading)=>location.pathname.replace(/\/$/,'')===path&&document.querySelector('main h1')&&document.querySelector('main h1').innerText!==heading,{timeout:20000},target.replace(/\/$/,''),oldHeading)
     check('SPA '+target+' preserves the same two running animations without reset',await page.evaluate(old=>{
      const e=document.querySelector('.season-snow'),animations=e.getAnimations({subtree:true}).filter(a=>a.animationName==='seasonal-flurry')
      return window.__snowDocumentToken==='same-document'&&e===window.__sharedSnow&&document.querySelectorAll('.season-snow').length===1&&animations.length===2&&animations.every((a,i)=>a===window.__sharedSnowAnimations[i]&&a.playState==='running'&&a.currentTime>=old[i].time)&&['::before','::after'].every(s=>Number(getComputedStyle(e,s).opacity)>=.68)&&getComputedStyle(e).pointerEvents==='none'
     },oldTimings))
   }
   const click=async selector=>{await page.waitForSelector(selector,{visible:true});await page.$eval(selector,e=>e.scrollIntoView({block:'center',behavior:'instant'}));await page.click(selector)}
   await nav('/news',()=>click('header a[href="/news"]'))
   await nav('/news/vkify-lampa-launch',()=>click('main a[href="/news/vkify-lampa-launch"]'))
   await nav('/news',()=>page.goBack({waitUntil:'domcontentloaded'}))
   await nav('/themes',()=>click('header a[href="/themes"]'))
   await nav('/themes/dracula',()=>click('main a[href="/themes/dracula"]'))
   await nav('/themes',()=>page.goBack({waitUntil:'domcontentloaded'}))
   await nav('/docs',()=>click('header a[href="/docs"]'))
   await nav('/docs/lampa',()=>click('main a[href="/docs/lampa"]'))

   const anchor=await page.$$eval('[data-docs-toc="desktop"] a[href*="#"]',els=>els.find(e=>e.getBoundingClientRect().width)?.getAttribute('href'))
   assert(anchor,'actual Lampa TOC link exists')
   await click('[data-docs-toc="desktop"] a[href="'+anchor+'"]')
   await page.waitForFunction(()=>location.hash.length>1)
   check('same-page anchor preserves uninterrupted snowfall',await page.evaluate(()=>{const e=document.querySelector('.season-snow');return e===window.__sharedSnow&&e.getAnimations({subtree:true}).filter(a=>a.animationName==='seasonal-flurry').every((a,i)=>a===window.__sharedSnowAnimations[i]&&a.playState==='running')&&Number(getComputedStyle(e,'::before').opacity)>=.68}))
   await nav('/docs/android',()=>click('[data-docs-toolbar] a[href="/docs/android"]'))
   await nav('/not-found-season-internal',()=>page.evaluate(()=>{const old=history.state||{};history.pushState({idx:(old.idx||0)+1,key:'fixture-season-error',usr:null},'', '/not-found-season-internal');dispatchEvent(new PopStateEvent('popstate',{state:history.state}))}))
   await nav('/',()=>click('main a[data-not-found-home]'))
   check('SPA traversal has no runtime errors',spa.errors.length===0)
 }finally{await spa.context.close()}
 if(oldDir)for(const route of ['/','/browser'])for(const [width,lang,theme] of [[1440,'ru','dark'],[390,'en','light']]){
  const p=await setup({width,lang,theme,reduced:width<=390||lang==='en',base:oldDir});try{await p.go(route);await capture(p.page,['baseline',route.slice(1)||'home',width,lang,theme].join('-'))}finally{await p.context.close()}
 }
 console.log('TOTAL '+count+' checks, '+records.length+' production configurations')
 if(report)await fs.writeFile(report,JSON.stringify({count,records},null,2))
}finally{await browser.close()}
