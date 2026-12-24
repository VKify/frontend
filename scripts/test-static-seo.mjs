import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { sitemapEntries, renderSitemap } from './site-sitemap.mjs'
import { themeIds } from '../src/data/themes.js'
import { newsSlugs } from '../src/data/news.js'
import { changelog } from '../src/data/changelog.js'
import { docsSlugs } from '../src/data/docs.js'
import { legacyWallpaperRedirects } from '../src/data/legacyWallpaperRoutes.js'
const dir=path.resolve(process.argv[2]||'dist')
const base='https://vkify.ru', htmlFor=route=>fs.readFile(path.join(dir,route.slice(1),'index.html'),'utf8')
const canonical=h=>h.match(/<link rel="canonical" href="([^"]+)"/)?.[1]
const meta=(h,attr,name)=>h.match(new RegExp('<meta '+attr+'="'+name+'" content="([^"]+)"'))?.[1]
let count=0
function check(label,pass){assert(pass,label);count++;console.log('PASS '+label)}
const xml=await fs.readFile(path.join(dir,'sitemap.xml'),'utf8')
check('production sitemap matches deterministic release source',xml===renderSitemap())
// Git may check out the XML with CRLF on Windows. The production XML remains byte-exact.
check('public source sitemap is updated',(await fs.readFile(new URL('../public/sitemap.xml',import.meta.url),'utf8')).replace(/\r\n/g,'\n')===xml)
const locs=[...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);check('sitemap canonical URLs unique',new Set(locs).size===locs.length&&locs.length===sitemapEntries().length)
const robots=await fs.readFile(path.join(dir,'robots.txt'),'utf8');check('robots points to actual sitemap and no all-site disallow for default bots',robots.includes('Sitemap: '+base+'/sitemap.xml')&&!/User-agent: \*\s*Disallow: \/\s*$/m.test(robots))
const seenTitles=new Set()
for(const {route} of sitemapEntries()){
  const h=await htmlFor(route),title=h.match(/<title[^>]*>(.*?)<\/title>/)?.[1],image=meta(h,'property','og:image')
  check('indexable canonical '+route,canonical(h)===base+route&&meta(h,'name','robots')==='index, follow'&&h.includes('data-vkify-snapshot='))
  check('meaningful locale, title, description '+route,h.startsWith('<!DOCTYPE html><html lang="ru"')&&meta(h,'property','og:locale')==='ru_RU'&&title?.length>5&&!seenTitles.has(title)&&meta(h,'name','description')?.length>10);seenTitles.add(title)
  check('OG matches canonical and Twitter image '+route,meta(h,'property','og:url')===canonical(h)&&image?.startsWith(base+'/')&&meta(h,'name','twitter:image')===image&&await fs.stat(path.join(dir,new URL(image).pathname.slice(1))).then(x=>x.isFile()))
  check('prerender contains visible heading '+route,!!h.match(/<h1(?:\s[^>]*)?>/)&&!/<h1[^>]*style="[^"]*opacity:\s*0(?:;|\s|\")/.test(h))
}
for(const route of ['/welcome','/uninstall','/theme/','/android-tv','/desktop','/docs/android','/docs/android-tv','/docs/desktop']){
 const h=await htmlFor(route);check('utility/upcoming route noindex '+route,canonical(h)===base+route&&meta(h,'name','robots')==='noindex, follow'&&!locs.includes(base+route)&&h.includes('data-vkify-snapshot='))
}
check('browser documentation alias uses canonical view guide',canonical(await htmlFor('/docs/browser'))===base+'/docs/view'&&!locs.includes(base+'/docs/browser'))
for(const redirect of legacyWallpaperRedirects){const h=await htmlFor(redirect.path);check('legacy wallpaper redirect '+redirect.path,h.includes('http-equiv="refresh"')&&h.includes('name="robots" content="noindex"')&&canonical(h)===base+redirect.target.split('#')[0]&&h.includes('location.replace('+JSON.stringify(redirect.target))&&!locs.includes(base+redirect.path))}
for(const {version} of changelog){const route='/changelog/'+version,h=await htmlFor(route);check('legacy release redirect '+route,h.includes('http-equiv="refresh"')&&canonical(h)===base+'/browser'+route&&h.includes('location.replace(')&&!locs.includes(base+route))}
check('all canonical 78 themes present',themeIds.length===78&&themeIds.every(id=>locs.includes(base+'/themes/'+id)))
check('all released news and docs represented',newsSlugs.every(slug=>locs.includes(base+'/news/'+slug))&&docsSlugs.every(slug=>locs.includes(base+'/docs/'+slug)))
const favicon=await fs.readFile(path.join(dir,'favicon.png'));check('128px lightweight favicon and retained SVG source',favicon.readUInt32BE(16)===128&&favicon.readUInt32BE(20)===128&&favicon.length<30000&&(await htmlFor('/')).includes('href="/favicon.png"')&&(await fs.stat(path.join(dir,'favicon.svg'))).isFile())
console.log(`TOTAL ${count} SEO/redirect/assets checks · ${locs.length} sitemap URLs`)