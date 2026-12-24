import fs from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer'
// The legacy SVG has a 1.1 MB embedded bitmap. Preserve its exact appearance
// in a small 128px browser-tab PNG, keeping the SVG as the editable source.
const source=fileURLToPath(new URL('../public/favicon.svg',import.meta.url))
const out=fileURLToPath(new URL('../public/favicon.png',import.meta.url))
const svg=await fs.readFile(source,'utf8')
const browser=await puppeteer.launch({headless:true,args:['--disable-background-networking','--disable-sync','--no-first-run','--disable-extensions','--host-resolver-rules=MAP * ~NOTFOUND']})
try {
  const page=await browser.newPage()
  await page.setViewport({width:128,height:128,deviceScaleFactor:1})
  await page.setRequestInterception(true)
  page.on('request',req=>req.url().startsWith('data:')||req.url().startsWith('about:')?req.continue():req.abort())
  await page.setContent('<style>html,body{margin:0;padding:0;width:128px;height:128px;background:transparent}svg{display:block}</style>'+svg)
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))})
  await page.screenshot({path:out,omitBackground:true})
  console.log('Favicon SVG', (await fs.stat(source)).size,'bytes; 128×128 PNG',(await fs.stat(out)).size,'bytes')
} finally { await browser.close() }