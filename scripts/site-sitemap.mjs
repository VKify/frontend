import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import config from '../src/config/index.js'
import { products } from '../src/data/products.js'
import { docsSlugs } from '../src/data/docs.js'
import { WEB_WALLPAPER_GUIDE } from '../src/data/legacyWallpaperRoutes.js'
import { changelog } from '../src/data/changelog.js'
import { news } from '../src/data/news.js'
import { themeIds } from '../src/data/themes.js'

// Include canonical indexable pages only; upcoming manuals, onboarding,
// arbitrary shared theme payloads, and retired redirect paths are excluded.
// lastmod is used only when there is a known source date, never build time.
export function sitemapEntries() {
  const paths = [
    '/', ...products.filter(p=>p.status==='ready'||p.id==='android').map(p=>p.href),
    '/firefox','/themes','/docs','/docs/lampa', WEB_WALLPAPER_GUIDE,
    ...docsSlugs.map(slug=>'/docs/'+slug), '/news','/browser/changelog','/privacy','/terms',
    ...themeIds.map(id=>'/themes/'+id),
  ]
  const entries = paths.map(route=>({route}))
  entries.push(...changelog.map(v=>({route:'/browser/changelog/'+v.version,date:v.date})),...news.map(post=>({route:'/news/'+post.slug,date:post.date})))
  return [...new Map(entries.map(entry=>[entry.route,entry])).values()].sort((a,b)=>a.route.localeCompare(b.route,'en'))
}
export function renderSitemap() {
  const base=config.app.url.replace(/\/$/,'')
  const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+sitemapEntries().map(({route,date})=>'  <url><loc>'+esc(base+route)+'</loc>'+(date&&/^\d{4}-\d{2}-\d{2}$/.test(date)?'<lastmod>'+date+'</lastmod>':'')+'</url>').join('\n')+'\n</urlset>\n'
}
if(process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) writeFileSync(fileURLToPath(new URL('../public/sitemap.xml',import.meta.url)),renderSitemap())