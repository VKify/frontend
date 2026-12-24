import fs from 'node:fs/promises'
import path from 'node:path'
import puppeteer from 'puppeteer'
import assert from 'node:assert/strict'
import config from '../src/config/index.js'
import { products } from '../src/data/products.js'
async function run(){
 const dir=path.resolve(process.argv[2]||'dist')
 const evidence=process.env.VKIFY_TEST_SCREENSHOTS
 if(evidence)await fs.mkdir(evidence,{recursive:true})
 const origin='http://127.0.0.1:49199',mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'}
 const browser=await puppeteer.launch({headless:true,args:['--disable-background-networking','--disable-sync','--no-first-run','--disable-extensions','--host-resolver-rules=MAP * ~NOTFOUND']})
 const routes=['/','/browser','/welcome','/lampa','/android','/android-tv','/desktop','/themes','/themes/dracula','/docs','/docs/view','/docs/lampa','/news','/news/vkify-lampa-launch','/browser/changelog','/browser/changelog/2.4.0','/privacy','/terms','/firefox','/uninstall','/not-found-probe']
 const matrix=[]
 for(const width of [320,390,820,1280,1440,1920])for(const lang of ['ru','en'])for(const theme of ['dark','light'])matrix.push({width,lang,theme})
 const issues=[],records=[],checks=[]
 const check=(name,value)=>{checks.push({name,pass:!!value});console.log(value?'PASS':'FAIL',name)}
 async function setup({width,lang,theme,mobile=width<=390,reduced=true,delayChunk=''}){
  const context=await browser.createBrowserContext(),page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.setViewport({width,height:width>=820?1000:844,deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile})
  if(mobile)await page.setUserAgent('Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Mobile Safari/537.36')
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'}])
  await page.evaluateOnNewDocument((lang,theme)=>{if(window!==window.top)return;try{localStorage.setItem('vkify-lang',lang);localStorage.setItem('vkify-theme',theme)}catch{}},lang,theme)
  await page.setRequestInterception(true)
  page.on('request',async request=>{
   try{const u=new URL(request.url());if(u.protocol==='data:')return request.continue();if(u.origin!==origin||request.method()!=='GET')return request.abort();
   let f=path.resolve(dir,'.'+decodeURIComponent(u.pathname));if(f!==dir&&!f.startsWith(dir+path.sep))return request.abort()
   if(request.isNavigationRequest()&&request.frame()===page.mainFrame())f=path.join(dir,'index.html')
   if(delayChunk&&path.basename(f).startsWith(delayChunk)&&path.extname(f)==='.js')await new Promise(r=>setTimeout(r,450));
   await request.respond({contentType:mime[path.extname(f)]||'application/octet-stream',body:await fs.readFile(f)})
   }catch{if(!request.isInterceptResolutionHandled())await request.abort().catch(()=>{})}
  })
  return {page,context,errors}
 }
 async function go(page,url){
  await page.goto(origin+url,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>!!document.querySelector('main h1,main h2,main [data-docs-article]'),{timeout:8000})
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))})
 }
 async function capture(page,name){if(evidence)await page.screenshot({path:path.join(evidence,name)})}
 async function collect(page){
  return page.evaluate(()=>{
   const root=document.documentElement
   const overflow=[...document.querySelectorAll('main *,footer *,header *')].filter(e=>{
     if(e.closest('[aria-hidden=true]')&&e.tagName!=='DIV')return false
     const r=e.getBoundingClientRect();return e.offsetWidth>0&&(r.right>innerWidth+1||r.left<-1)&&r.height>0
   }).map(e=>{let b=e.getBoundingClientRect(),s=getComputedStyle(e);return {tag:e.tagName,cls:typeof e.className==='string'?e.className.slice(0,125):'',text:e.innerText?.trim().slice(0,34)||'',l:Math.round(b.left),r:Math.round(b.right),w:Math.round(b.width),position:s.position,overflow:s.overflowX}}).filter(x=>x.w>=10).slice(0,15)
   const tiny=[...document.querySelectorAll('header button,main button,main a[role=button],main a:has(svg):not(:has(span:not(.sr-only)))')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.height<43&&r.width<43&&getComputedStyle(e).visibility!=='hidden'}).map(e=>{const b=e.getBoundingClientRect();return {w:Math.round(b.width),h:Math.round(b.height),name:(e.getAttribute('aria-label')||e.title||e.innerText||e.className).toString().slice(0,78)}}).slice(0,10)
   return {width:innerWidth,scrollWidth:root.scrollWidth,overflow,tiny,header:document.querySelector('header nav')?.getBoundingClientRect().height||null}
  })
 }
 try{
  // Use two workers; if a narrow viewport is genuinely clipped, the report
  // includes visible overflowing elements rather than masking them globally.
  const queue=matrix.slice()
  async function worker(){
    while(queue.length){const cfg=queue.shift(),{page,context,errors}=await setup(cfg)
      try{for(const route of routes){let errorBefore=errors.length
        try{await go(page,route);const data=await collect(page),record={...cfg,route,...data,errors:errors.slice(errorBefore)};records.push(record);if(data.scrollWidth>data.width||record.errors.length)issues.push(record)}catch(err){issues.push({...cfg,route,error:err.message})}
      }}finally{await context.close()}
    }
  }
  if(process.env.VKIFY_POLISH_QUICK!=='1')await Promise.all([worker(),worker()])
  if(process.env.VKIFY_POLISH_QUICK!=='1')for(const width of [320,390])for(const lang of ['ru','en'])for(const theme of ['dark','light']){
    const {page,context}=await setup({width,lang,theme,mobile:false})
    try{await go(page,'/');const v=await collect(page);records.push({width,lang,theme,desktopUA:true,route:'/',...v});if(v.scrollWidth>v.width)issues.push({width,lang,theme,desktopUA:true,route:'/',...v})}finally{await context.close()}
  }
  const interaction=[]
  for(const theme of ['dark','light']){
    const {page,context}=await setup({width:390,lang:'en',theme})
    try{
      await go(page,'/');const menu='header button[aria-label="Menu"]'
      const header=await page.$$eval('header button',els=>els.filter(e=>e.offsetWidth).map(e=>{let b=e.getBoundingClientRect();return {label:e.getAttribute('aria-label'),w:b.width,h:b.height}}))
      check(theme+' localized 44px mobile header',header.length===2&&header.every(x=>x.w>=44&&x.h>=44&&x.label&&!/[А-Яа-я]/.test(x.label)))
      const ctas=await page.$$eval('main section:first-child .site-primary-action,main section:first-child button.site-focus',els=>els.filter(e=>e.offsetWidth).map(e=>[e.textContent.trim(),Math.round(e.getBoundingClientRect().height)]))
      check(theme+' mobile hero CTA controls at least 44px and matched height',ctas.length>=2&&ctas.every(x=>x[1]>=44)&&new Set(ctas.map(x=>x[1])).size===1)
      await page.$eval(menu,e=>e.focus());await page.keyboard.press('Enter');await page.waitForSelector('dialog[open][data-site-menu]',{visible:true})
      await capture(page,'menu-'+theme+'.png')
      check(theme+' dialog fills a phone viewport',await page.$eval('dialog[open]',e=>Math.round(e.getBoundingClientRect().width)===innerWidth))
      check(theme+' mobile native dialog focus and named close',await page.evaluate(()=>document.activeElement?.getAttribute('aria-label')==='Close menu'&&document.body.style.overflow==='hidden'))
      await page.keyboard.press('Tab')
      check(theme+' Tab stays inside modal',await page.evaluate(()=>!!document.activeElement?.closest('dialog[open][data-site-menu]')))
      const language='dialog[open] button[aria-label="Language: English"]'
      await page.$eval(language,e=>e.focus());await page.keyboard.press('Enter')
      await page.waitForSelector('dialog[open] [role=menuitemradio]',{visible:true})
      check(theme+' language menu portaled within modal and focused',await page.evaluate(()=>!!document.activeElement?.closest('dialog[open] [role=menu]')))
      await page.keyboard.press('Home');await page.keyboard.press('Enter')
      await page.waitForFunction(()=>document.documentElement.lang==='ru'&&!!document.querySelector('dialog[open]'))
      const ruLanguage=await page.$eval('dialog[open] button[aria-haspopup=menu]',e=>e.getAttribute('aria-label'))
      check(theme+' language switches without closing mobile navigation',ruLanguage.includes('Русский'))
      // Switch back with arrow/end selection, then test nested installation menu
      await page.$eval('dialog[open] button[aria-haspopup=menu]',e=>e.focus());await page.keyboard.press('Enter')
      await page.waitForSelector('dialog[open] [role=menuitemradio]',{visible:true});await page.keyboard.press('End');await page.keyboard.press('Enter')
      await page.waitForFunction(()=>document.documentElement.lang==='en')
      const install=await page.$$('dialog[open] button[aria-haspopup=menu]')
      if(install.length!==2)throw Error('Expected language and install triggers')
      await install[1].focus();await page.keyboard.press('Enter')
      await page.waitForSelector('dialog[open] [role=menuitem]',{visible:true})
      check(theme+' nested install dropdown stays in native modal',await page.evaluate(()=>!!document.activeElement?.closest('dialog[open] [role=menu]')))
      await page.keyboard.press('Escape')
      await page.waitForFunction(()=>document.querySelector('dialog[open]')&&!document.querySelector('dialog[open] [role=menu]'))
      check(theme+' first Escape closes only child menu',await page.evaluate(()=>!!document.querySelector('dialog[open]')))
      await page.keyboard.press('Escape')
      await page.waitForFunction(()=>!document.querySelector('dialog[open]'))
      check(theme+' second Escape closes modal, restores focus and scroll',await page.evaluate(()=>document.activeElement?.getAttribute('aria-label')==='Menu'&&document.body.style.overflow===''))
      await page.$eval(menu,e=>e.focus());await page.keyboard.press('Enter');await page.waitForSelector('dialog[open]')
      await page.setViewport({width:1440,height:1000,deviceScaleFactor:1})
      await page.waitForFunction(()=>!document.querySelector('dialog[open]')&&document.body.style.overflow==='')
      check(theme+' resize clears modal and body lock',true)
      await page.setViewport({width:390,height:844,deviceScaleFactor:1,isMobile:true,hasTouch:true})
      await go(page,'/news')
      const dest=await page.$$eval('main a[href^="/news/"]',links=>{const a=links.at(-1);a.scrollIntoView({block:'center',behavior:'instant'});return a.getAttribute('href')})
      await new Promise(r=>setTimeout(r,150))
      const before=await page.evaluate(()=>scrollY)
      await page.$$eval('main a[href^="/news/"]',links=>links.at(-1).click())
      await page.waitForFunction(d=>location.pathname===d&&!!document.querySelector('main article h1'),{},dest)
      await page.waitForFunction(()=>scrollY<=2)
      await page.goBack({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>location.pathname==='/news')
      await new Promise(r=>setTimeout(r,350))
      const after=await page.evaluate(()=>scrollY)
      check(theme+' news Back restores prior layout position',before>100&&Math.abs(after-before)<24)
      interaction.push({theme,header,ctas,back:{before,after}})
      await go(page,'/themes/dracula')
      check(theme+' visible preview copy controls >=44px',await page.$$eval('main button[aria-label]',els=>{const found=els.filter(e=>/Copy/.test(e.getAttribute('aria-label'))&&e.offsetWidth>0);return found.length>=2&&found.every(e=>{let b=e.getBoundingClientRect();return b.width>=44&&b.height>=44})}))
      await go(page,'/lampa')
      check(theme+' Lampa gallery arrows >=44px',await page.$$eval('main button[aria-label]',els=>{const found=els.filter(e=>/^(Previous|Next) screenshot/.test(e.getAttribute('aria-label')));return found.length===2&&found.every(e=>{let b=e.getBoundingClientRect();return b.width>=44&&b.height>=44})}))
      await go(page,'/browser');await page.$eval('#screenshots',e=>e.scrollIntoView({block:'start',behavior:'instant'}))
      const dots=await page.$$eval('#screenshots button.site-dot-target',els=>els.filter(e=>e.offsetWidth>0).map(e=>[Math.round(e.getBoundingClientRect().width),Math.round(e.getBoundingClientRect().height),e.getAttribute('aria-pressed')]))
      check(theme+' screenshot dots preserve 44px hit areas',dots.length===6&&dots.every(x=>x[0]>=44&&x[1]>=44))
      const active=await page.$eval('#screenshots button.site-dot-target[aria-pressed=true]',e=>e.getAttribute('aria-label'))
      await new Promise(r=>setTimeout(r,5300))
      check(theme+' reduced motion stops carousel autoplay',await page.$eval('#screenshots button.site-dot-target[aria-pressed=true]',e=>e.getAttribute('aria-label'))===active)
      await capture(page,'gallery-'+theme+'.png')
      await go(page,'/privacy');await capture(page,'privacy-'+theme+'.png')
    }catch(error){checks.push({name:theme+' interaction sequence',pass:false,error:String(error)});console.error(error)}finally{await context.close()}
  }
  for(const theme of ['dark','light']){
    const {page,context}=await setup({width:320,lang:'ru',theme,mobile:false})
    try{await go(page,'/privacy');check(theme+' Russian privacy title fits the actual width',await page.$eval('h1',e=>{const r=e.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(e);return Array.from(range.getClientRects()).every(b=>b.left>=r.left-1&&b.right<=r.right+1)}));await capture(page,'privacy-320-ru-'+theme+'.png')
      await go(page,'/');check(theme+' home at 320 desktop-UA no root overflow',await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth));await capture(page,'home-320-'+theme+'.png')
    }finally{await context.close()}
  }
  { // A real delayed lazy chunk must not flash a replacement loading page.
    const {page,context}=await setup({width:1440,lang:'en',theme:'dark',reduced:false,delayChunk:'Lampa-'})
    try{
      await go(page,'/');const before=await page.$eval('main h1',e=>e.innerText)
      await page.evaluate(()=>{window.routeSamples=[];window.routeSampleTimer=setInterval(()=>window.routeSamples.push({heading:document.querySelector('main h1')?.innerText||null,spinner:!![...document.querySelectorAll('main [role=status]')].find(e=>e.innerText==='Loading…')}),30)})
      await page.$eval('main a[href="/lampa"]',e=>e.click())
      await page.waitForFunction(()=>location.pathname==='/lampa'&&document.querySelector('main h1')?.innerText.includes('Lampa'),{timeout:8000})
      const samples=await page.evaluate(()=>{clearInterval(window.routeSampleTimer);return window.routeSamples})
      check('slow lazy navigation retains the prior heading until new content commits',samples.some(x=>x.heading===before)&&samples.every(x=>x.heading!==null&&!x.spinner))
      interaction.push({transition:{samples:samples.length,previous:samples.filter(x=>x.heading===before).length,blank:samples.filter(x=>!x.heading||x.spinner).length}})
    }catch(error){checks.push({name:'slow lazy transition',pass:false,error:String(error)});console.error(error)}finally{await context.close()}
  }
  const footerMetrics=[]
  const footerConfig=config.navigation.footer
  const footerHrefs=[...products,...footerConfig.product,...footerConfig.resources,...footerConfig.community,...footerConfig.legal,...config.social].map(item=>item.href).concat(['/', '/browser/changelog', 'mailto:'+config.app.email, '/products/platforms/NOTICE.md'])
  const providerHrefs=['https://vk.ru/vkify?analytics_screen=profile&levelId=3650&source=donut_banner&w=donut_payment822543105','https://pay.cloudtips.ru/p/b59e1765','https://t.me/tribute/app?startapp=dE4k']
  for(const [width,lang,theme] of [[320,'ru','dark'],[320,'en','light'],[390,'en','light'],[390,'ru','dark'],[820,'ru','light'],[820,'en','dark'],[1280,'ru','dark'],[1440,'en','dark'],[1920,'ru','light']]){
    const {page,context}=await setup({width,lang,theme}),tag=[width,lang,theme].join(' ')
    try{
      await go(page,'/browser');await page.evaluate(()=>window.scrollTo({top:650,behavior:'instant'}));await page.waitForSelector('[data-floating-scroll-top]')
      check(tag+' floating back-to-top available while reading',true)
      await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));await page.waitForFunction(()=>!document.querySelector('[data-floating-scroll-top]')&&scrollY>500)
      await new Promise(r=>setTimeout(r,500))
      const footer=await page.evaluate(()=>{
        const f=document.querySelector('footer'),row=f.querySelector('[data-footer-grid]'),brand=row.querySelector('[data-footer-brand]');const r=f.getBoundingClientRect();const nav=[...row.querySelectorAll('nav')].map(e=>{let b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height}});return {height:r.height,nav,brandTop:brand.getBoundingClientRect().top,hrefs:[...f.querySelectorAll('a')].map(a=>a.getAttribute('href')),linkTargets:[...row.querySelectorAll('nav a')].map(a=>a.getBoundingClientRect().height),legal:[...f.querySelectorAll('a[href="/privacy"], a[href="/terms"], [data-footer-scroll-top]')].map(e=>{let b=e.getBoundingClientRect(),at=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);return {href:e.getAttribute('href'),reachable:!!at&&e.contains(at),height:b.height}}),width:innerWidth,scrollWidth:document.documentElement.scrollWidth}
      })
      check(tag+' all original footer destinations retained',footerHrefs.every(h=>footer.hrefs.includes(h)))
      check(tag+' footer avoids horizontal overflow and overlay on legal controls',footer.width===footer.scrollWidth&&footer.legal.length===3&&footer.legal.every(x=>x.reachable&&x.height>=(width<768?44:36)))
      check(tag+' navigation uses consistent link targets',footer.linkTargets.length===19&&footer.linkTargets.every(h=>h>=(width<768?40:32)))
      check(tag+' footer columns align without an unused tablet grid cell',width<768?Math.abs(footer.nav[0].y-footer.nav[1].y)<1:footer.nav.every(x=>Math.abs(x.y-footer.nav[0].y)<1))
      if(width===820)check(tag+' tablet footer below prior measured 1180px height',footer.height<900)
      await capture(page,'footer-'+width+'-'+lang+'-'+theme+'.png')
      await page.$eval('[data-donate-trigger]',e=>{e.scrollIntoView({block:'center',behavior:'instant'});e.focus({preventScroll:true})});await page.waitForFunction(()=>document.activeElement?.matches('[data-donate-trigger]'))
      const previousY=await page.evaluate(()=>scrollY)
      await page.keyboard.press('Enter');await page.waitForSelector('dialog[open][data-donate-dialog]')
      const modal=await page.evaluate(()=>{let d=document.querySelector('dialog[open][data-donate-dialog]'),r=d.getBoundingClientRect();return {w:r.width,h:r.height,scrollHeight:d.scrollHeight,clientHeight:d.clientHeight,focus:document.activeElement?.getAttribute('aria-label'),title:!!document.getElementById(d.getAttribute('aria-labelledby')),description:!!document.getElementById(d.getAttribute('aria-describedby')),closeSize:document.activeElement?.getBoundingClientRect().height,body:document.body.style.overflow,links:[...d.querySelectorAll('[data-donate-option]')].map(a=>({href:a.href,target:a.target,rel:a.rel,rect:a.getBoundingClientRect().toJSON()}))}})
      check(tag+' support native dialog named, focus placed and body locked',modal.title&&modal.description&&modal.focus&&modal.body==='hidden'&&modal.closeSize>=44)
      check(tag+' support providers unchanged and all controls fit',modal.links.length===3&&modal.links.every((l,i)=>l.href===providerHrefs[i]&&l.target==='_blank'&&l.rel.includes('noopener')&&l.rect.width>0&&l.rect.height>=44)&&modal.w<width&&modal.h<=(width>=820?1000:844)-20)
      if(width===320)check(tag+' support panel is compact at phone width',modal.h<560)
      await capture(page,'donate-'+width+'-'+lang+'-'+theme+'.png')
      for(let i=0;i<5;i++){await page.keyboard.press('Tab');check(tag+' support Tab '+(i+1)+' contained in native dialog',await page.evaluate(()=>!!document.activeElement?.closest('dialog[open][data-donate-dialog]')||document.activeElement===document.body))}
      await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('dialog[open][data-donate-dialog]')&&document.body.style.overflow==='')
      check(tag+' support Escape restores trigger and original scroll',await page.evaluate(y=>document.activeElement?.matches('[data-donate-trigger]')&&Math.abs(scrollY-y)<2,previousY))
      await page.$eval('[data-donate-trigger]',e=>e.click());await page.waitForSelector('dialog[open][data-donate-dialog]')
      await page.mouse.click(2,2);await page.waitForFunction(()=>!document.querySelector('dialog[open][data-donate-dialog]'))
      check(tag+' support backdrop dismisses without leaving scroll lock',await page.evaluate(()=>document.body.style.overflow===''))
      await page.$eval('[data-footer-scroll-top]',e=>e.click());await page.waitForFunction(()=>scrollY<2)
      check(tag+' in-flow footer back-to-top works',true)
      footerMetrics.push({width,lang,theme,height:footer.height,dialogHeight:modal.h,dialogWidth:modal.w})
    }catch(error){checks.push({name:tag+' footer interaction',pass:false,error:String(error)});console.error(error)}finally{await context.close()}
  }
  { // Short/landscape viewport: native dialog scrolls instead of clipping the providers.
    const {page,context}=await setup({width:320,lang:'ru',theme:'dark'})
    try{await page.setViewport({width:320,height:440,isMobile:true,hasTouch:true,deviceScaleFactor:1});await go(page,'/');await page.$eval('[data-donate-trigger]',e=>{e.scrollIntoView({block:'center',behavior:'instant'});e.focus();e.click()});await page.waitForSelector('dialog[open][data-donate-dialog]');const fits=await page.$eval('dialog[open][data-donate-dialog]',d=>{d.scrollTop=d.scrollHeight;const r=d.getBoundingClientRect(),last=d.querySelector('[data-donate-option="tribute"]').getBoundingClientRect();return r.height<=innerHeight-20&&d.scrollHeight>d.clientHeight&&last.bottom<=r.bottom&&last.top>=r.top});check('short mobile viewport can scroll to last payment provider',fits);await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('dialog[open][data-donate-dialog]'))}finally{await context.close()}
  }
  const res={total:records.length,issues,interaction,footerMetrics,checks,smallControls:records.filter(r=>r.width===390&&r.lang==='en'&&r.theme==='dark'&&r.tiny?.length).map(r=>({route:r.route,tiny:r.tiny}))}
  console.log(JSON.stringify(res,null,2))
  if(evidence)await fs.writeFile(path.join(evidence,'audit.json'),JSON.stringify({records,issues,interaction,footerMetrics,checks},null,2))
  assert.equal(issues.length,0,'Unexpected horizontal overflow or runtime errors')
  assert(checks.every(c=>c.pass),'Interaction checks failed: '+checks.filter(c=>!c.pass).map(c=>c.name).join(', '))
 }finally{await browser.close()}
}
await run()
