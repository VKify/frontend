import fs from 'node:fs/promises'
import path from 'node:path'
import http from 'node:http'
import assert from 'node:assert/strict'
import puppeteer from 'puppeteer'
import { once } from 'node:events'

// Exercise the exact static distribution (not a Vite development server).
// Every external request is intercepted; no accounts, telemetry, or real VK.
const dir=path.resolve(process.argv[2]||'dist')
const resultFile=process.env.VKIFY_ENTRY_REPORT
const baseline=process.env.VKIFY_ENTRY_BASELINE==='1'
const executablePath=process.env.VKIFY_ENTRY_EXECUTABLE||undefined
const firefox=process.env.VKIFY_ENTRY_BROWSER==='firefox'
const delay=Number(process.env.VKIFY_ENTRY_CHUNK_DELAY||0)
const pause=ms=>new Promise(r=>setTimeout(r,ms))
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.xml':'application/xml','.txt':'text/plain'}
async function readHtmlRoutes(folder=dir){const out=[];for(const entry of await fs.readdir(folder,{withFileTypes:true})){const full=path.join(folder,entry.name);if(entry.isDirectory())out.push(...await readHtmlRoutes(full));else if(entry.name==='index.html'){const html=await fs.readFile(full,'utf8');if(html.includes('data-vkify-snapshot=')&&!html.includes('http-equiv="refresh"'))out.push('/'+path.relative(dir,folder).split(path.sep).filter(Boolean).join('/'))}}return out}
const routes=process.env.VKIFY_ENTRY_ROUTES?.split(',')||await readHtmlRoutes()
assert(routes.length>0)
const server=http.createServer(async(req,res)=>{try{const url=new URL(req.url,'http://127.0.0.1'), rel=decodeURIComponent(url.pathname).replace(/^\/+/,''),full=path.resolve(dir,rel);if(full!==dir&&!full.startsWith(dir+path.sep)){res.writeHead(403).end();return}let target=full;const st=await fs.stat(target).catch(()=>null);if(st?.isDirectory())target=path.join(target,'index.html');const body=await fs.readFile(target);if(delay&&path.extname(target)==='.js')await pause(delay);res.writeHead(200,{'content-type':mime[path.extname(target)]||'application/octet-stream','cache-control':'no-store','content-length':body.length});res.end(body)}catch{res.writeHead(404).end('fixture missing')}})
server.listen(0,'127.0.0.1');await once(server,'listening');const origin='http://127.0.0.1:'+server.address().port
const browser=await puppeteer.launch({headless:true,...(executablePath?{executablePath}:{}),...(firefox?{browser:'firefox'}:{args:['--disable-background-networking','--disable-sync','--no-first-run','--disable-extensions','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']})})
const records=[],errors=[]
const variants=JSON.parse(process.env.VKIFY_ENTRY_VARIANTS||'[{"lang":"ru","theme":"dark","width":1440},{"lang":"ru","theme":"light","width":1440},{"lang":"en","theme":"dark","width":390},{"lang":"en","theme":"light","width":1440}]')
const jobs=variants.flatMap(cfg=>routes.map(route=>({...cfg,route})))
function metricSummary(record){return {route:record.route,lang:record.lang,theme:record.theme,width:record.width,reactErrors:record.reactErrors,otherErrors:record.otherErrors,staticVisible:record.timeline.some(x=>x.h1&&x.visible&&x.snapshot),blankFrames:record.blankFrames,canonical:record.final?.canonical,finalLang:record.final?.lang,finalTheme:record.final?.theme}}
// Optional interaction smoke through the mounted production page, using actual
// navigation and controls rather than dispatching internal callbacks.
async function interactions(page,cfg){
  const passed=[]
  if(cfg.route==='/news'){
    await page.click('[data-news-search]');await page.type('[data-news-search]','Firefox')
    await page.waitForSelector('[data-news-results] [data-news-card="firefox-support"]')
    await page.click('[data-news-results] [data-news-card="firefox-support"]');await page.waitForFunction(()=>location.pathname==='/news/firefox-support'&&!!document.querySelector('main article h1'))
    await page.goBack({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>location.pathname==='/news'&&document.querySelector('[data-news-search]')?.value==='Firefox')
    passed.push('news actual search → article → Back restores query')
  }
  if(cfg.route==='/docs/browser'){
    await page.$eval('[data-docs-search-trigger]',e=>{e.scrollIntoView({block:'center',behavior:'instant'});e.focus()});await page.keyboard.press('Enter');await page.waitForSelector('[data-docs-palette][open] input',{visible:true})
    await page.type('[data-docs-palette][open] input','voice messages');await page.waitForSelector('[data-docs-search] a[href="/docs/center#voice_download"]',{visible:true});await page.click('[data-docs-search] a[href="/docs/center#voice_download"]');await page.waitForFunction(()=>location.pathname==='/docs/center'&&location.hash==='#voice_download'&&!!document.getElementById('voice_download'))
    passed.push('docs actual search, direct anchor and keyboard-open')
  }
  if(cfg.route==='/lampa'){
    const first='#lampa-examples button[aria-pressed]:nth-child(1)',next='#lampa-examples button[aria-pressed]:nth-child(2)'
    assert.equal(await page.$eval(first,e=>e.getAttribute('aria-pressed')),'true');await page.$eval(next,e=>{e.scrollIntoView({block:'center',behavior:'instant'});e.focus()});await page.keyboard.press('Enter');await page.waitForFunction(s=>document.querySelector(s)?.getAttribute('aria-pressed')==='true',{},next)
    passed.push('Lampa screenshot starts at 1, keyboard thumbnail selection')
  }
  if(cfg.route==='/themes/dracula'){
    const button='button[data-theme-apply="'+(cfg.width<1024?'mobile':'desktop')+'"]'
    await page.waitForSelector(button+'[aria-busy="false"]',{visible:true});await page.$eval(button,e=>{e.scrollIntoView({block:'center',behavior:'instant'});e.focus()});await page.keyboard.press('Enter');await page.waitForSelector('dialog[open]',{visible:true});await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('dialog[open]'))
    passed.push('theme apply missing-extension dialog opens/closes by keyboard')
  }
  if(cfg.route==='/'&&cfg.width>=1280){
    const language=await page.$$eval('header button[aria-haspopup="menu"]',nodes=>nodes.find(e=>e.getBoundingClientRect().width&&/^(RU|EN)$/.test(e.innerText.trim()))?.getAttribute('aria-controls'))
    assert(language,'visible language switcher');const selector='header button[aria-controls="'+language+'"]';await page.click(selector);await page.waitForSelector('[role="menuitemradio"][aria-checked="false"]',{visible:true});await page.click('[role="menuitemradio"][aria-checked="false"]');await page.waitForFunction(lang=>document.documentElement.lang!==lang,{},cfg.lang)
    passed.push('actual language menu changes locale')
  }
  return passed
}
async function work(){while(jobs.length){const cfg=jobs.shift(),record={...cfg,reactErrors:[],otherErrors:[],blocked:[],localFailures:[]};let context;try{
 context=await browser.createBrowserContext();const page=await context.newPage();await page.setViewport({width:cfg.width,height:900,deviceScaleFactor:1,...(!firefox&&cfg.ua?{isMobile:true,hasTouch:true}:{})});
 if(cfg.ua)await page.setUserAgent(cfg.ua)
 if(!firefox)await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'},{name:'prefers-color-scheme',value:cfg.system||cfg.theme}]);
 await page.evaluateOnNewDocument(({lang,theme,storage})=>{if(window!==top)return;if(storage===false){for(const key of ['localStorage','sessionStorage'])Object.defineProperty(window,key,{configurable:true,get(){throw new DOMException('Storage blocked by test','SecurityError')}})}else{try{localStorage.setItem('vkify-lang',lang);localStorage.setItem('vkify-theme',theme)}catch{}};const start=performance.now();window.__entryTimeline=[];let prior='';const poll=()=>{const h=document.querySelector('main h1'),root=document.querySelector('#root');let visible=!!h;for(let el=h;el&&visible;el=el.parentElement){const css=getComputedStyle(el);visible=css.display!=='none'&&css.visibility!=='hidden'&&Number(css.opacity)>.01;}const record={ms:Math.round(performance.now()-start),h1:h?.textContent?.trim().slice(0,100)||null,visible,snapshot:root?.hasAttribute('data-vkify-snapshot')||false,root:!!root?.firstElementChild,lang:document.documentElement?.lang,theme:document.documentElement?.className};const key=JSON.stringify({...record,ms:0});if(key!==prior){window.__entryTimeline.push(record);prior=key}if(performance.now()-start<20000)requestAnimationFrame(poll)};requestAnimationFrame(poll)},cfg)
 page.on('pageerror',err=>(/Minified React error #|Hydration failed|hydration mismatch/i.test(err.message)?record.reactErrors:record.otherErrors).push(err.message));page.on('console',msg=>{if(msg.type()!=='error')return;const text=msg.text();if(/Minified React error #|Hydration failed|hydration mismatch|did not match|server HTML/i.test(text))record.reactErrors.push(text);else if(!/Failed to load resource|ERR_FAILED|NS_ERROR|ERR_BLOCKED|ERR_ABORTED/.test(text))record.otherErrors.push(text)});
 await page.setRequestInterception(true);page.on('request',req=>{const url=req.url();if(url.startsWith(origin+'/')||url.startsWith('data:')||url.startsWith('blob:')||url.startsWith('about:'))return req.continue().catch(()=>{});if(url==='https://api.github.com/repos/VKify/vkify-extension/releases/latest'&&req.method()==='GET'){
   record.releaseFixture=true
   return req.respond({status:200,headers:{'access-control-allow-origin':origin,'content-type':'application/json'},body:JSON.stringify({tag_name:'v2.4.0',assets:[{name:'vkify-test.xpi',browser_download_url:origin+'/test-download.xpi'}]})}).catch(error=>record.otherErrors.push(String(error)))
 }record.blocked.push(new URL(url).hostname);return req.abort().catch(()=>{})});page.on('response',resp=>{if(resp.url().startsWith(origin+'/')&&resp.status()>=400)record.localFailures.push(resp.url().replace(origin,''))});
 await page.goto(origin+cfg.route,{waitUntil:'domcontentloaded',timeout:30000});await page.waitForSelector('main h1',{timeout:15000});if(!baseline)await page.waitForSelector('#root[data-vkify-mounted=true]',{timeout:15000});await pause(400);record.timeline=await page.evaluate(()=>window.__entryTimeline);record.final=await page.evaluate(()=>({h1:document.querySelector('main h1')?.innerText,title:document.title,canonical:document.querySelector('link[rel=canonical]')?.href,locale:document.querySelector('meta[property="og:locale"]')?.content,lang:document.documentElement.lang,navigatorLang:navigator.language,theme:document.documentElement.className,rootFlag:document.querySelector('#root')?.getAttribute('data-vkify-snapshot'),mounted:document.querySelector('#root')?.getAttribute('data-vkify-mounted'),overflow:document.documentElement.scrollWidth>innerWidth,nav:location.pathname,localLang:(()=>{try{return localStorage.getItem('vkify-lang')}catch{return null}})(),localTheme:(()=>{try{return localStorage.getItem('vkify-theme')}catch{return null}})(),js:performance.getEntriesByType('resource').filter(e=>e.name.startsWith(location.origin)&&e.name.endsWith('.js')).map(e=>({path:e.name.slice(location.origin.length),bytes:e.decodedBodySize})),domContentLoadedMs:performance.getEntriesByType('navigation')[0]?.domContentLoadedEventEnd,fcpMs:performance.getEntriesByName('first-contentful-paint')[0]?.startTime}));
 let seen=false;record.blankFrames=record.timeline.filter(t=>{if(t.h1&&t.visible)seen=true;return seen&&(!t.h1||!t.visible)}).length;
 if(process.env.VKIFY_ENTRY_INTERACT==='1')record.interactions=await interactions(page,cfg);
 const navLang=record.final?.navigatorLang?.slice(0,2).toLowerCase();const expectedLang=cfg.storage===false?(['ru','en'].includes(navLang)?navLang:'ru'):cfg.lang;
 const good=record.final?.h1&&record.final.lang===expectedLang&&record.final.theme.split(' ').includes(cfg.theme==='system'?(cfg.system||'light'):cfg.theme)&&!record.reactErrors.length&&!record.otherErrors.length&&!record.localFailures.length&&!record.blankFrames&&(baseline||(record.final.mounted==='true'&&record.final.locale===(expectedLang==='en'?'en_US':'ru_RU')&&(delay===0||record.timeline.some(x=>x.h1&&x.visible&&x.snapshot))&&!record.final.rootFlag));
 if(!good)errors.push(metricSummary(record));console.log((good?'PASS':'FAIL')+' '+JSON.stringify(metricSummary(record)));
 }catch(error){record.failure=String(error);errors.push({...cfg,failure:String(error)});console.log('FAIL '+JSON.stringify({...cfg,failure:String(error)}));}finally{records.push(record);await context?.close()}}}
try{await Promise.all(Array.from({length:firefox?1:4},()=>work()));if(resultFile)await fs.writeFile(resultFile,JSON.stringify({browser:await browser.version(),records,errors},null,2));console.log(`TOTAL ${records.length-errors.length}/${records.length} production cold entries (${await browser.version()})`);if(!baseline)assert.equal(errors.length,0,JSON.stringify(errors.slice(0,8)))}finally{await browser.close();await new Promise(r=>server.close(r))}