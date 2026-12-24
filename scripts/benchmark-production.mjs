import fs from 'node:fs/promises'
import http from 'node:http'
import path from 'node:path'
import { once } from 'node:events'
import { gzipSync } from 'node:zlib'
import puppeteer from 'puppeteer'
import assert from 'node:assert/strict'

// A reproducible offline network/CPU experiment, not live-site CWV or Lighthouse.
// Local static files served compressed with an explicit browser cache model;
// all third-party HTTPS requests are blocked, including analytics and fonts.
// Cold = fresh browser context, warm = normal navigation from about:blank.
const dir=path.resolve(process.argv[2]||'dist')
const report=process.argv[3]||process.env.VKIFY_PERF_REPORT
const repeats=Number(process.env.VKIFY_PERF_REPEATS||3)
const routes=(process.env.VKIFY_PERF_ROUTES||'/,/browser,/docs/browser,/news,/themes').split(',')
const profiles=[
 {name:'desktop',width:1440,height:1000,latency:40,download:10_000_000/8,upload:5_000_000/8,cpu:1,mobile:false},
 {name:'mobile-emulated',width:390,height:844,latency:150,download:1_600_000/8,upload:750_000/8,cpu:4,mobile:true},
]
const kinds={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.txt':'text/plain','.xml':'application/xml'}
const memory=new Map()
const server=http.createServer(async(req,res)=>{try{
 const pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);let file=path.resolve(dir,pathname.replace(/^\/+/,''));if(file!==dir&&!file.startsWith(dir+path.sep)){res.writeHead(403).end();return}
 const stat=await fs.stat(file).catch(()=>null);if(stat?.isDirectory())file=path.join(file,'index.html');else if(!stat&&process.env.VKIFY_PERF_SPA_FALLBACK==='1'&&!path.extname(pathname))file=path.join(dir,'index.html');const ext=path.extname(file);const compress=/^(\.html|\.css|\.js|\.json|\.svg|\.xml|\.txt)$/.test(ext);const encoding=compress&&/gzip/i.test(req.headers['accept-encoding']||'')?'gzip':'identity';const key=file+':'+encoding;let bytes=memory.get(key);if(!bytes){const raw=await fs.readFile(file);bytes=encoding==='gzip'?gzipSync(raw):raw;memory.set(key,bytes)}
 const cache=ext==='.html'?'no-cache':pathname.startsWith('/assets/')?'public, max-age=31536000, immutable':'public, max-age=3600';res.writeHead(200,{'content-type':kinds[ext]||'application/octet-stream','content-length':bytes.length,'cache-control':cache,'vary':'Accept-Encoding',...(encoding==='gzip'?{'content-encoding':'gzip'}:{})});res.end(bytes)
 }catch{res.writeHead(404).end('fixture missing')}})
server.listen(0,'127.0.0.1');await once(server,'listening');const origin='http://127.0.0.1:'+server.address().port
const browser=await puppeteer.launch({headless:true,...(process.env.VKIFY_PERF_CHROME?{executablePath:process.env.VKIFY_PERF_CHROME}:{}),args:['--disable-background-networking','--disable-sync','--no-first-run','--disable-extensions','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']})
const records=[];const wait=ms=>new Promise(r=>setTimeout(r,ms))
const round=v=>typeof v==='number'?Math.round(v*10)/10:null
async function pair(profile,route,run){
 const context=await browser.createBrowserContext();const page=await context.newPage();const errors=[];const failures=[];const cdp=await page.createCDPSession();try{
 await page.setViewport({width:profile.width,height:profile.height,deviceScaleFactor:1,isMobile:profile.mobile,hasTouch:profile.mobile});if(profile.mobile)await page.setUserAgent('Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36')
 await page.emulateMediaFeatures([{name:'prefers-color-scheme',value:'dark'},{name:'prefers-reduced-motion',value:'no-preference'}])
 await cdp.send('Network.enable');await cdp.send('Network.setBlockedURLs',{urls:['https://*','wss://*']});await cdp.send('Network.setCacheDisabled',{cacheDisabled:false});await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:profile.latency,downloadThroughput:profile.download,uploadThroughput:profile.upload,connectionType:profile.mobile?'cellular3g':'wifi'});await cdp.send('Emulation.setCPUThrottlingRate',{rate:profile.cpu});
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.url().startsWith(origin+'/')&&r.status()>=400)failures.push(r.url().slice(origin.length))})
 await page.evaluateOnNewDocument(()=>{if(window!==top)return;try{localStorage.setItem('vkify-lang','ru');localStorage.setItem('vkify-theme','dark')}catch{};const state=window.__perfCapture={longtasks:[],lcp:0,cls:0,firstHeading:0,mounted:0};try{new PerformanceObserver(list=>{for(const e of list.getEntries())state.longtasks.push({start:e.startTime,duration:e.duration})}).observe({type:'longtask',buffered:true})}catch{};try{new PerformanceObserver(list=>{for(const e of list.getEntries()){state.lcp=e.startTime;state.lcpElement=e.element?.tagName||null;state.lcpUrl=e.url?.startsWith(location.origin)?e.url.slice(location.origin.length):null}}).observe({type:'largest-contentful-paint',buffered:true})}catch{};try{new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)state.cls+=e.value}).observe({type:'layout-shift',buffered:true})}catch{};const observe=()=>{const root=document.querySelector('#root');if(root?.hasAttribute('data-vkify-mounted')&&!state.mounted)state.mounted=performance.now();const h=document.querySelector('main h1');if(!state.firstHeading&&h){let visible=true;for(let e=h;e&&visible;e=e.parentElement){const s=getComputedStyle(e);visible=s.display!=='none'&&s.visibility!=='hidden'&&Number(s.opacity)>.01;}if(visible)state.firstHeading=performance.now()}if(!state.mounted||!state.firstHeading)requestAnimationFrame(observe)};requestAnimationFrame(observe)})
 for(const cache of ['cold','warm']){
  if(cache==='warm'){
    // Complete initial lazy fetches before measuring a real cache revisit.
    await page.waitForNetworkIdle({idleTime:500,timeout:30000})
    await page.goto('about:blank');await wait(250)
  }errors.length=0;failures.length=0
  await page.goto(origin+route,{waitUntil:'domcontentloaded',timeout:45000});await page.waitForSelector('#root[data-vkify-mounted="true"]',{timeout:45000});await page.waitForSelector('main h1',{timeout:15000});await wait(1000)
  const data=await page.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];const local=performance.getEntriesByType('resource').filter(e=>e.name.startsWith(location.origin+'/')).map(e=>({path:e.name.slice(location.origin.length),initiator:e.initiatorType,start:e.startTime,responseEnd:e.responseEnd,transfer:e.transferSize,encoded:e.encodedBodySize,decoded:e.decodedBodySize}));const state=window.__perfCapture;return {ttfb:n.responseStart,fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime||0,lcp:state.lcp,lcpElement:state.lcpElement,lcpUrl:state.lcpUrl,cls:state.cls,mounted:state.mounted,firstHeading:state.firstHeading,dcl:n.domContentLoadedEventEnd,htmlTransfer:n.transferSize,htmlEncoded:n.encodedBodySize,htmlDecoded:n.decodedBodySize,longtasks:state.longtasks,resources:local,h1:document.querySelector('main h1').innerText,theme:document.documentElement.className}})
  const entry={profile:profile.name,route,run,cache,...data,errors:[...errors],failures:[...failures]};records.push(entry)
  const localTransfer=data.htmlTransfer+data.resources.reduce((n,r)=>n+r.transfer,0),js=data.resources.filter(r=>r.path.endsWith('.js')),jsDecoded=js.reduce((n,r)=>n+r.decoded,0),longMs=data.longtasks.reduce((n,r)=>n+r.duration,0)
  console.log(JSON.stringify({profile:profile.name,route,run,cache,ttfb:round(data.ttfb),fcp:round(data.fcp),lcp:round(data.lcp),mount:round(data.mounted),heading:round(data.firstHeading),cls:round(data.cls),longs:data.longtasks.length,longMs:round(longMs),localTransfer,jsDecoded,failures:failures.length,errors:errors.length}))
  assert.equal(errors.length,0);assert.equal(failures.length,0);assert(data.fcp&&data.firstHeading&&data.mounted,'Expected paint and mount metrics')
 }
 }finally{await context.close()}
}
const med=values=>{const a=values.filter(v=>Number.isFinite(v)).sort((a,b)=>a-b);return a.length?round(a[Math.floor(a.length/2)]):null}
try{for(const profile of profiles)for(const route of routes)for(let run=1;run<=repeats;run++)await pair(profile,route,run)
 const summary=profiles.flatMap(profile=>routes.flatMap(route=>['cold','warm'].map(cache=>{const a=records.filter(r=>r.profile===profile.name&&r.route===route&&r.cache===cache);return {profile:profile.name,route,cache,samples:a.length,ttfb:med(a.map(r=>r.ttfb)),fcp:med(a.map(r=>r.fcp)),lcp:med(a.map(r=>r.lcp)),mounted:med(a.map(r=>r.mounted)),firstHeading:med(a.map(r=>r.firstHeading)),cls:med(a.map(r=>r.cls)),longtasks:med(a.map(r=>r.longtasks.length)),longMs:med(a.map(r=>r.longtasks.reduce((n,t)=>n+t.duration,0))),localTransfer:med(a.map(r=>r.htmlTransfer+r.resources.reduce((n,x)=>n+x.transfer,0))),jsTransfer:med(a.map(r=>r.resources.filter(x=>x.path.endsWith('.js')).reduce((n,x)=>n+x.transfer,0))),jsDecoded:med(a.map(r=>r.resources.filter(x=>x.path.endsWith('.js')).reduce((n,x)=>n+x.decoded,0))),cssTransfer:med(a.map(r=>r.resources.filter(x=>x.path.endsWith('.css')).reduce((n,x)=>n+x.transfer,0)))}})))
 if(report)await fs.writeFile(report,JSON.stringify({browser:await browser.version(),profiles,repeats,summary,records},null,2));console.log('MEDIANS',JSON.stringify(summary));console.log('TOTAL '+records.length+' controlled entries')
} finally {await browser.close();await new Promise(r=>server.close(r))}