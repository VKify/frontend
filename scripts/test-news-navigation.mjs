import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import puppeteer from 'puppeteer'
import { news } from '../src/data/news.js'

// Run against a clean client build, optionally with the production prerender.
// A real Chromium document loads local files only. Analytics are captured as
// inert calls; neither a live analytics account nor real visitor data is used.
const dir = path.resolve(process.argv[2] || 'dist')
const prod = process.argv[3] && path.resolve(process.argv[3])
const shots = process.env.VKIFY_TEST_SCREENSHOTS
if (shots) await fs.mkdir(shots, { recursive: true })
const origin = 'http://127.0.0.1:49199'
const mime = { '.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2' }
const results = [], failures = [], metrics = []
function check(label, condition, detail) {
  results.push({ label, pass: !!condition, ...(detail === undefined ? {} : { detail }) })
  console.log(condition ? 'PASS' : 'FAIL', label, condition || detail === undefined ? '' : JSON.stringify(detail))
  if (!condition) failures.push(label)
}
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
const expectedRelease = ['music-visualizer-and-web-wallpapers-1-8-6','audio-ad-blocking-1-8-5','firefox-support']
const sentinel = '__private_news_probe_428a__'
const homeHtml = await fs.readFile(path.join(dir, 'index.html'), 'utf8')
assert(/<div\s+id="root"[^>]*>\s*<\/div>/.test(homeHtml), 'Use a client-only build, not a prerendered home page for every route')
const browser = await puppeteer.launch({ headless:true, args:['--disable-background-networking','--disable-sync','--no-first-run','--disable-extensions','--host-resolver-rules=MAP * ~NOTFOUND'] })
async function setup({width,lang,theme,timezone='America/Los_Angeles'}) {
  const context = await browser.createBrowserContext(), page = await context.newPage(), requests = [], errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.setViewport({ width, height:width<=390?844:1000, deviceScaleFactor:1, isMobile:width<=390, hasTouch:width<=390 })
  if (width<=390) await page.setUserAgent('Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Mobile Safari/537.36')
  await page.emulateTimezone(timezone)
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}])
  await page.evaluateOnNewDocument((lang,theme) => {
    if (window!==window.top) return
    try { localStorage.setItem('vkify-lang',lang); localStorage.setItem('vkify-theme',theme) } catch {}
    window.dataLayer=[]
    window.__ymTrace=[]
    window.ym=(...args)=>window.__ymTrace.push(args)
  },lang,theme)
  await page.setRequestInterception(true)
  page.on('request', async request => {
    try {
      const u = new URL(request.url())
      if (u.protocol==='data:') return request.continue()
      requests.push({url:request.url(),method:request.method(),body:request.postData()})
      if (u.origin!==origin || request.method()!=='GET') return request.abort()
      let file=path.resolve(dir,'.'+decodeURIComponent(u.pathname))
      if (file!==dir && !file.startsWith(dir+path.sep)) return request.abort()
      if (request.isNavigationRequest() && request.frame()===page.mainFrame()) file=path.join(dir,'index.html')
      await request.respond({contentType:mime[path.extname(file)]||'application/octet-stream',body:await fs.readFile(file)})
    } catch { if(!request.isInterceptResolutionHandled())await request.abort().catch(()=>{}) }
  })
  return {page,context,requests,errors}
}
async function go(page,route) {
  await page.goto(origin+route,{waitUntil:'domcontentloaded'})
  await page.waitForSelector('main h1')
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))})
}
const capture = async (page,name) => { if(shots) {await wait(300);await page.screenshot({path:path.join(shots,name)})} }
const cards = page => page.$$eval('[data-news-card]', items=>items.map(x=>x.dataset.newsCard))
const newsView = page => page.evaluate(()=>({ query:document.querySelector('[data-news-search]')?.value,category:document.querySelector('[data-news-filter][aria-pressed=true]')?.dataset.newsFilter,scroll:Math.round(scrollY),focus:document.activeElement?.dataset.newsCard,ids:[...document.querySelectorAll('[data-news-card]')].map(e=>e.dataset.newsCard),url:location.pathname+location.search+location.hash,history:history.state }))
async function waitList(page) {await page.waitForSelector('[data-news-search]');await page.waitForFunction(()=>location.pathname==='/news');await wait(120)}
async function selectRelease(page) {
  await page.$eval('[data-news-search]',e=>e.focus());await page.keyboard.type('VKify');await page.click('[data-news-filter="release"]')
  await page.waitForFunction(()=>document.querySelectorAll('[data-news-card]').length===3)
}
async function openLast(page) {
  await page.$eval('[data-news-card="firefox-support"]',e=>e.scrollIntoView({block:'center',behavior:'instant'}));await wait(90)
  const prev = await newsView(page)
  await page.click('[data-news-card="firefox-support"]');await page.waitForSelector('main article h1');await page.waitForFunction(()=>location.pathname==='/news/firefox-support')
  return prev
}
const restoreMatches = (a,b) => a.query===b.query && a.category===b.category && JSON.stringify(a.ids)===JSON.stringify(b.ids) && Math.abs(a.scroll-b.scroll)<=12 && b.focus==='firefox-support' && b.url==='/news'
function expectedDate(post,lang) { return new Intl.DateTimeFormat(lang==='ru'?'ru-RU':'en-US',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(post.date)) }
async function selectorData(page,sel) {return page.$eval(sel,e=>({text:e.textContent.trim(),date:e.getAttribute('datetime')}))}
const same = (a,b) => JSON.stringify(a)===JSON.stringify(b)
try {
  const matrix=[]
  for(const width of [320,390,820,1280,1440,1920])for(const lang of ['ru','en'])for(const theme of ['dark','light'])matrix.push({width,lang,theme})
  const queue=matrix.slice()
  async function worker(){
    while(queue.length){const cfg=queue.shift(),{width,lang,theme}=cfg,tag=[width,lang,theme].join(' '),{page,context,requests,errors}=await setup(cfg)
      try {
        await go(page,'/news');await wait(300)
        check(tag+' complete original catalogue and canonical path',same(await cards(page),news.map(p=>p.slug))&&page.url()===origin+'/news')
        const initial=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,filters:[...document.querySelectorAll('[data-news-filter]')].map(e=>({label:e.innerText,pressed:e.getAttribute('aria-pressed'),rect:e.getBoundingClientRect().toJSON()})),input:document.querySelector('[data-news-search]').getAttribute('aria-label'),status:document.querySelector('[data-news-count]').getAttribute('aria-live'),masked:!!document.querySelector('[data-news-search]').closest('.ym-hide-content')&&document.querySelector('[data-news-search]').classList.contains('ym-disable-keys')&&!!document.querySelector('[data-news-results]').closest('.ym-hide-content'),names:[...document.querySelectorAll('[data-news-card]')].every(e=>!!document.getElementById(e.getAttribute('aria-labelledby'))),animations:document.querySelector('main').getAnimations({subtree:true}).filter(a=>a.playState==='running').length}))
        check(tag+' all 4 categories visible and adequately sized',initial.filters.length===4&&initial.filters.filter(x=>x.pressed==='true').length===1&&initial.filters.every(x=>x.rect.left>=0&&x.rect.right<=width+1&&x.rect.height>=(width<640?44:36)),initial.filters)
        check(tag+' accessible labels, live results, replay masking and card names',!!initial.input&&initial.status==='polite'&&initial.masked&&initial.names)
        check(tag+' no list clipping or continuous motion',initial.width===initial.scrollWidth&&initial.animations===0, {width:initial.width,scrollWidth:initial.scrollWidth,animations:initial.animations})
        check(tag+' first date matches source outside UTC timezone',same(await selectorData(page,'[data-news-card] time'),{text:expectedDate(news[0],lang),date:news[0].date}))
        if ((width===320&&lang==='ru'&&theme==='dark')||(width===390&&lang==='en'&&theme==='light')||(width===1440&&lang==='ru'&&theme==='dark')) await capture(page,'news-'+width+'-'+lang+'-'+theme+'.png')
        const callsBefore=await page.evaluate(()=>JSON.stringify({ga:window.dataLayer,ym:window.__ymTrace}))
        await page.$eval('[data-news-search]',e=>e.focus());await page.keyboard.type(sentinel);await page.waitForSelector('[data-news-empty]')
        check(tag+' unmatched query has empty state and announced zero',await page.$eval('[data-news-count]',e=>e.textContent.includes('0')))
        const privateState=await page.evaluate(()=>({serialized:JSON.stringify({ga:window.dataLayer,ym:window.__ymTrace,history:history.state,local:{...localStorage},session:{...sessionStorage},url:location.href}),calls:JSON.stringify({ga:window.dataLayer,ym:window.__ymTrace})}))
        check(tag+' private query never enters URL, history, storage, analytics or requests',!privateState.serialized.includes(sentinel)&&!JSON.stringify(requests).includes(sentinel)&&privateState.calls===callsBefore,{queryInState:privateState.serialized.includes(sentinel),queryInRequest:JSON.stringify(requests).includes(sentinel),analyticsUnchanged:privateState.calls===callsBefore})
        await page.click('[data-news-clear]');check(tag+' clear button returns focus and resets result list',await page.evaluate(()=>document.activeElement===document.querySelector('[data-news-search]')&&document.activeElement.value==='')&&same(await cards(page),news.map(p=>p.slug)))
        await page.keyboard.type(sentinel);await page.waitForSelector('[data-news-empty]');await page.keyboard.press('Escape');check(tag+' Escape clears search without navigating',await page.$eval('[data-news-search]',e=>e.value==='')&&page.url()===origin+'/news')
        await page.click('[data-news-filter="feature"]');await page.$eval('[data-news-search]',e=>e.focus());await page.keyboard.type(sentinel);await page.waitForSelector('[data-news-empty]');await page.click('[data-news-reset]');check(tag+' empty reset clears both query and category, restores focus',await page.evaluate(()=>document.activeElement===document.querySelector('[data-news-search]')&&document.activeElement.value===''&&document.querySelector('[data-news-filter="all"]').getAttribute('aria-pressed')==='true')&&same(await cards(page),news.map(p=>p.slug)))
        const bodyQuery=lang==='ru'?'прокси':'proxy'
        await page.$eval('[data-news-search]',e=>e.focus());await page.keyboard.type(bodyQuery);await page.waitForSelector('[data-news-card="vkify-lampa-launch"]')
        const bodyResult=await page.evaluate(()=>({ids:[...document.querySelectorAll('[data-news-card]')].map(e=>e.dataset.newsCard),query:document.querySelector('[data-news-search]').value,snippet:document.querySelector('[data-news-snippet]')?.innerText,masked:!!document.querySelector('[data-news-snippet]')?.closest('.ym-hide-content'),filterCounts:Object.fromEntries([...document.querySelectorAll('[data-news-filter]')].map(e=>[e.dataset.newsFilter,Number(e.lastElementChild.textContent)])),card:document.querySelector('[data-news-card]').getBoundingClientRect().toJSON(),cover:document.querySelector('[data-news-card] img').getBoundingClientRect().toJSON(),title:document.querySelector('[data-news-card] h2').getBoundingClientRect().toJSON(),scrollWidth:document.documentElement.scrollWidth}))
        check(tag+' body-only query finds Lampa with useful local snippet',same(bodyResult.ids,['vkify-lampa-launch'])&&bodyResult.snippet?.toLowerCase().includes(bodyQuery)&&bodyResult.masked,bodyResult)
        check(tag+' category counts reflect the filtered query',same(bodyResult.filterCounts,{all:1,announcement:1,release:0,feature:0}),bodyResult.filterCounts)
        check(tag+' body search uses readable responsive result layout',bodyResult.scrollWidth===width&&bodyResult.card.right<=width+1&&(width<640?bodyResult.title.y>=bodyResult.cover.bottom:bodyResult.title.x>=bodyResult.cover.right),bodyResult)
        if((width===320&&lang==='ru'&&theme==='dark')||(width===390&&lang==='en'&&theme==='light'))await capture(page,'search-'+width+'-'+lang+'-'+theme+'.png')
        await page.click('[data-news-filter="release"]');await page.waitForSelector('[data-news-show-all]')
        check(tag+' wrong category offers other matching category without erasing query',await page.$eval('[data-news-search]',e=>e.value)===bodyQuery&&await page.$eval('[data-news-count]',e=>e.textContent.includes('0')))
        if(width===390&&lang==='en'&&theme==='light')await capture(page,'category-'+width+'-'+lang+'-'+theme+'.png')
        await page.click('[data-news-show-all]');await page.waitForSelector('[data-news-card="vkify-lampa-launch"]')
        check(tag+' show all preserves keyword, matches, and focus',await page.evaluate(q=>document.activeElement===document.querySelector('[data-news-search]')&&document.activeElement.value===q&&document.querySelector('[data-news-filter="all"]').getAttribute('aria-pressed')==='true',bodyQuery)&&same(await cards(page),['vkify-lampa-launch']))
        await page.click('[data-news-clear]');await page.keyboard.type(lang==='ru'?'эквалайзер':'equalizer');await page.waitForSelector('[data-news-card="vkify-2-0-0"]')
        check(tag+' title relevance first and body-only second',same(await cards(page),['equalizer','vkify-2-0-0'])&&await page.$eval('[data-news-card="vkify-2-0-0"] [data-news-snippet]',e=>e.innerText.toLowerCase().includes(document.documentElement.lang==='ru'?'эквалайзер':'equalizer')))
        if((width===1440&&lang==='ru'&&theme==='dark')||(width===820&&lang==='en'&&theme==='light')) await capture(page,'search-'+width+'-'+lang+'-'+theme+'.png')
        await page.$eval('[data-news-card="equalizer"]',e=>e.focus());await page.keyboard.press('Enter');await page.waitForSelector('main article h1');await page.waitForFunction(()=>location.pathname==='/news/equalizer')
        check(tag+' keyboard article navigation focuses article heading',await page.evaluate(()=>document.activeElement===document.querySelector('main article h1')&&document.activeElement.tabIndex===-1))
        await page.click('[data-news-back="top"]');await waitList(page)
        check(tag+' keyboard return restores matching card and query',await page.evaluate(()=>document.activeElement?.dataset.newsCard==='equalizer'&&document.querySelector('[data-news-search]').value===(document.documentElement.lang==='ru'?'эквалайзер':'equalizer')))
        await page.click('[data-news-clear]');await page.keyboard.type(lang==='ru'?'кадры меню':'navigation frames');await page.waitForSelector('[data-news-card="vkify-2-2-0"]')
        check(tag+' multiple nonadjacent words find the correct article',same(await cards(page),['vkify-2-2-0']))
        await page.click('[data-news-clear]');
        await selectRelease(page)
        check(tag+' query plus category filters to exact 3 posts',same(await cards(page),expectedRelease))
        if(width===390&&lang==='en'&&theme==='light')await capture(page,'news-filtered-390-en-light.png')
        const before=await openLast(page)
        await page.waitForFunction(()=>document.querySelector('link[rel=canonical]')?.getAttribute('href')==='https://vkify.ru/news/firefox-support')
        const post= news.find(n=>n.slug==='firefox-support')
        const article=await page.evaluate(()=>({title:document.querySelector('main article h1').textContent,headingTop:document.querySelector('main article h1').getBoundingClientRect().top,coverTop:document.querySelector('main article img').getBoundingClientRect().top,meta:document.querySelector('meta[property="og:locale"]').content,desc:document.querySelector('meta[name=description]').content,scrollWidth:document.documentElement.scrollWidth,viewport:innerWidth,link:document.querySelector('[data-news-back="top"]').getAttribute('href')}))
        check(tag+' correct article, title before original image, locale and canonical',article.title===post.translations[lang].title&&article.headingTop<article.coverTop&&article.meta===(lang==='ru'?'ru_RU':'en_US')&&article.desc===post.translations[lang].excerpt&&article.link==='/news')
        check(tag+' correct article date and no horizontal overflow',same(await selectorData(page,'main article time'),{text:expectedDate(post,lang),date:post.date})&&article.scrollWidth===width)
        if ((width===320&&lang==='ru'&&theme==='dark')||(width===390&&lang==='en'&&theme==='light')||(width===1440&&lang==='ru'&&theme==='dark')) await capture(page,'article-'+width+'-'+lang+'-'+theme+'.png')
        await page.goBack({waitUntil:'domcontentloaded'});await waitList(page);const back=await newsView(page)
        check(tag+' browser Back restores category, query, exact filtered position and focus',restoreMatches(before,back),{before,back})
        await page.goForward({waitUntil:'domcontentloaded'});await page.waitForSelector('main article h1');await page.click('[data-news-back="top"]');await waitList(page);const explicit=await newsView(page)
        check(tag+' explicit All news restores the same history entry and focus',restoreMatches(before,explicit),{before,explicit})
        check(tag+' no uncaught application errors',errors.length===0,errors)
        metrics.push({width,lang,theme,scrollBefore:before.scroll,back:back.scroll,explicit:explicit.scroll})
      } catch(error) {check(tag+' scenario completes',false,String(error));console.error(error)}finally{await context.close()}
    }
  }
  await Promise.all([worker(),worker()])
  for(const cfg of [{width:320,lang:'ru',theme:'dark'},{width:1440,lang:'en',theme:'light',timezone:'Asia/Tokyo'}]){
    const {page,context,errors}=await setup(cfg),tag='related/fallback '+cfg.width
    try{
      await go(page,'/news');await selectRelease(page);const before=await openLast(page)
      await page.click('main section [data-news-card]');await page.waitForFunction(()=>location.pathname==='/news/vkify-lampa-launch')
      await page.click('main section [data-news-card="vkify-2-2-0"]');await page.waitForFunction(()=>location.pathname==='/news/vkify-2-2-0')
      await page.click('[data-news-back="bottom"]');await waitList(page);const after=await newsView(page)
      check(tag+' related chain returns to exact original list',restoreMatches(before,after),{before,after})
      await openLast(page);await page.reload({waitUntil:'domcontentloaded'});await page.waitForSelector('main article h1');await page.click('[data-news-back="top"]');await waitList(page)
      check(tag+' stale return after reload falls back to fresh public list',await page.$eval('[data-news-search]',e=>e.value==='')&&same(await cards(page),news.map(p=>p.slug)))
      await go(page,'/news/vkify-lampa-launch');await page.click('[data-news-back="top"]');await waitList(page)
      check(tag+' direct article URL falls back safely to fresh list',await page.$eval('[data-news-search]',e=>e.value==='')&&same(await cards(page),news.map(p=>p.slug)))
      await go(page,'/news/nonexistent-news-probe');await page.waitForFunction(()=>document.querySelector('meta[name=robots]')?.content.includes('noindex'))
      await page.click('main a[href="/news"]');await waitList(page);check(tag+' missing article has nonindex fallback link',same(await cards(page),news.map(p=>p.slug)))
      check(tag+' no uncaught errors',errors.length===0,errors)
    }catch(error){check(tag+' sequence completes',false,String(error));console.error(error)}finally{await context.close()}
  }
  if(prod){
    const listHtml=await fs.readFile(path.join(prod,'news/index.html'),'utf8')
    check('production list canonical and all original article hrefs',listHtml.includes('rel="canonical" href="https://vkify.ru/news"')&&news.every(p=>listHtml.includes('href="/news/'+p.slug+'"')))
    for(const p of news){const html=await fs.readFile(path.join(prod,'news',p.slug,'index.html'),'utf8');check('production article SEO/date '+p.slug,html.includes('rel="canonical" href="https://vkify.ru/news/'+p.slug+'"')&&html.includes('property="og:type" content="article"')&&html.includes('datetime="'+p.date+'"')&&html.includes('data-news-article-body'))}
  }
  if(shots)await fs.writeFile(path.join(shots,'news-audit.json'),JSON.stringify({checks:results,metrics,failures},null,2))
  console.log(`TOTAL ${results.filter(x=>x.pass).length}/${results.length} news checks; ${metrics.length} responsive scenarios`)
  assert.equal(failures.length,0,failures.join('; '))
} finally { await browser.close() }
