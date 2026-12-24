import fs from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import puppeteer from 'puppeteer'
import { products } from '../src/data/products.js'
import { themes } from '../src/data/themes.js'
import { news } from '../src/data/news.js'
import { legacyNewsOg } from './social-preview-manifest.mjs'
// Usage: node scripts/test-social-previews.mjs [public-dir] [prerender-dir]
// VKIFY_TEST_SCREENSHOTS creates three thumbnail sheets, offline.
async function run(){
  const publicDir=path.resolve(process.argv[2]||'public')
  const prerenderDir=process.argv[3]&&path.resolve(process.argv[3])
  const screenshots=process.env.VKIFY_TEST_SCREENSHOTS
  const files=[
    {rel:'og-image.png',title:'VKify / fallback'},
    {rel:'og/products/ecosystem.png',title:'Экосистема',route:'/'},
    ...products.map(p=>({rel:p.image.slice(1),title:p.id,route:p.href})),
    ...themes.map(t=>({rel:'og/themes/'+t.id+'.png',title:t.name,route:'/themes/'+t.id})),
    ...news.map(p=>({rel:p.image.slice(1),title:p.slug,route:'/news/'+p.slug,alias:legacyNewsOg[p.slug]}))
  ]
  let checks=0
  const check=(name,value)=>{assert(value,name);checks++;console.log('PASS',name)}
  const data=[]
  const hashes=new Set()
  for(const file of files){
    const buffer=await fs.readFile(path.join(publicDir,file.rel))
    const hash=crypto.createHash('sha256').update(buffer).digest('hex')
    check('distinct visual '+file.rel,!hashes.has(hash));hashes.add(hash)
    data.push({...file,data:'data:image/'+(file.rel.endsWith('.webp')?'webp':'png')+';base64,'+buffer.toString('base64')})
    if(file.alias)check('legacy image equals redesigned cover '+file.alias,Buffer.compare(buffer,await fs.readFile(path.join(publicDir,file.alias)))===0)
    if(prerenderDir&&file.route){
      const html=await fs.readFile(path.join(prerenderDir,file.route.replace(/^\//,''),'index.html'),'utf8')
      const expected='https://vkify.ru/'+file.rel
      const exact=html.includes('property="og:image" content="'+expected+'"')&&html.includes('name="twitter:image" content="'+expected+'"')&&html.includes('property="og:image:width" content="1200"')&&html.includes('property="og:image:height" content="630"')
      check('prerendered social metadata '+file.route,exact)
      check('prerendered file matches '+file.rel,Buffer.compare(buffer,await fs.readFile(path.join(prerenderDir,file.rel)))===0)
    }
  }
  check('released themes, products, fallback and news account for every unique file',files.length===themes.length+products.length+news.length+2)
  const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')
  const browser=await puppeteer.launch({headless:true,args:['--disable-background-networking','--disable-sync','--no-first-run','--disable-extensions','--host-resolver-rules=MAP * ~NOTFOUND']})
  try{
    const page=await browser.newPage()
    await page.setViewport({width:1560,height:1000,deviceScaleFactor:1})
    await page.setRequestInterception(true)
    page.on('request',req=>req.url().startsWith('data:')||req.url().startsWith('about:')?req.continue():req.abort())
    const themeFiles=data.filter(f=>f.rel.startsWith('og/themes/'))
    const sections=[
      ['01 · VKify — продукты и новости',data.filter(f=>!f.rel.startsWith('og/themes/')),'og-products-news.png'],
      ['02 · VKify — темы, 1–39',themeFiles.slice(0,39),'og-themes-01.png'],
      ['03 · VKify — темы, 40–78',themeFiles.slice(39),'og-themes-02.png']
    ]
    if(screenshots)await fs.mkdir(screenshots,{recursive:true})
    for(const [title,entries,name] of sections){
      const cells=entries.map(f=>`<div class="tile"><img src="${f.data}" alt=""><p>${esc(f.title)}</p></div>`).join('')
      await page.setContent(`<meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;padding:24px;background:#0d1829;color:#f8fafc;font-family:"Segoe UI",Arial,sans-serif}h1{font-size:30px;margin:0 0 7px}header{margin-bottom:20px}p{font-size:15px;margin:8px 0 0;overflow-wrap:anywhere;line-height:1.3}.grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:18px 12px}.tile{min-width:0}img{width:100%;aspect-ratio:1200/630;object-fit:contain;display:block;border-radius:4px}</style><header><h1>${esc(title)}</h1><p>${entries.length} уникальных превью · 1200×630</p></header><main class="grid">${cells}</main>`,{waitUntil:'load'})
      const dims=await page.evaluate(async()=>{await Promise.all([...document.images].map(img=>img.decode()));return [...document.images].map(img=>[img.naturalWidth,img.naturalHeight])})
      entries.forEach((f,i)=>check('decoded 1200x630 '+f.rel,dims[i]?.[0]===1200&&dims[i]?.[1]===630))
      if(screenshots)await page.screenshot({path:path.join(screenshots,name),fullPage:true})
    }
  }finally{await browser.close()}
  console.log('TOTAL '+checks+' social artwork checks')
}
await run()
