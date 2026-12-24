#!/usr/bin/env node
// Regenerate selected product previews using the same local platform artwork as ProductMark.
// OG_PRODUCTS=android,android-tv,desktop,ecosystem node scripts/generate-lampa-og.mjs
// OG_CHROME_EXECUTABLE can point to an existing Chromium/Chrome on the build host.
// All artwork inputs are local, including the original SVG from Lampa.
import puppeteer from 'puppeteer'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { platformMarks, desktopPlatformIds, androidAttribution } from '../src/data/platformMarks.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const local = relative => path.join(root, relative)
const asset = async relative => 'data:image/svg+xml;base64,' + (await fs.readFile(local(relative))).toString('base64')
const lampaLogo = await asset('public/products/lampa/logo-icon.svg')
const chromeLogo = await asset('public/browsers/chrome.svg')
const firefoxLogo = await asset('public/browsers/firefox.svg')
const vkSource = await fs.readFile(local('src/components/common/Logo.jsx'), 'utf8')
const vkPaths = [...vkSource.matchAll(/d="([^"]+)"/g)].map(([, d]) => d)
if (vkPaths.length !== 2) throw new Error('VKify logo source changed: review artwork before rendering')
const vk = color => '<svg viewBox="0 0 231 148" fill="' + color + '" xmlns="http://www.w3.org/2000/svg">' + vkPaths.map(d => '<path d="' + d + '"/>').join('') + '</svg>'
const logos = Object.fromEntries(await Promise.all(Object.entries(platformMarks).map(async ([id, mark]) => [id, await asset('public' + mark.src)])))
const platformImage = id => '<img src="' + logos[id] + '" alt=""/>'
const tile = (kind, contents) => '<div class="tile ' + kind + '">' + contents + '</div>'
const lampaTile = tile('lampa', '<img src="' + lampaLogo + '" alt=""/>')
const androidTile = tile('android-mark', platformImage('android'))
const tvTile = tile('tv-mark', platformImage('android') + '<div class="tv-label">TV</div>')
const desktopTile = tile('desktop-mark', desktopPlatformIds.map(id => '<div class="os ' + id + '">' + platformImage(id) + '</div>').join(''))
const satellite = (position, contents, label) => '<div class="satellite ' + position + '">' + contents + '<span>' + label + '</span></div>'
const platformTiles = [
  satellite('browser', tile('browser-mark', '<img src="' + chromeLogo + '" alt=""/><img src="' + firefoxLogo + '" alt=""/>'), 'Браузер'),
  satellite('android', androidTile, 'Android'),
  satellite('lampa', lampaTile, 'Lampa'),
  satellite('tv', tvTile, 'Android TV'),
  satellite('desktop', desktopTile, 'Desktop'),
].join('')

const titles = { ecosystem: 'Экосистема для ВКонтакте', lampa: 'Плагин для Lampa', android: 'Android', 'android-tv': 'Android TV', desktop: 'Компьютеры' }
const platformTilesById = { lampa: lampaTile, android: androidTile, 'android-tv': tvTile, desktop: desktopTile }
function html(id) {
  const ecosystem = id === 'ecosystem', subtitle = titles[id]
  const androidVisible = ecosystem || id === 'android' || id === 'android-tv'
  return `<!doctype html><html lang="ru"><meta charset="utf-8"><style>
    *{box-sizing:border-box}html,body{margin:0;width:1200px;height:630px;overflow:hidden;font-family:Onest,Inter,"Segoe UI",sans-serif}
    body{color:#fff;background:radial-gradient(ellipse at 100% -10%,#193b73,transparent 58%),linear-gradient(125deg,#0b1429,#090e1b 65%,#0b1120)}
    .left{position:absolute;left:56px;top:198px;width:590px}
    .left svg{display:block;width:68px;height:45px}
    h1{font-size:106px;line-height:1;letter-spacing:-.065em;font-weight:900;margin:18px 0 13px}
    .subtitle{font-size:40px;color:#afd3ff;letter-spacing:-.03em;font-weight:700;line-height:1.15;white-space:nowrap;margin:0}
    .art{position:absolute;left:655px;top:112px;width:488px;height:407px;border-radius:32px;overflow:hidden;border:1px solid rgba(147,197,253,.16);background:radial-gradient(ellipse at center,#174799,transparent 72%),#080e22}
    .dots,.axis,.ring{position:absolute;pointer-events:none}
    .dots{inset:0;background-image:radial-gradient(#93c5fd 1px,transparent 1px);background-size:22px 22px;opacity:.3}
    .ring{inset:13%;border:1px solid rgba(147,197,253,.2);border-radius:50%}.ring.inner{inset:26%}
    .axis.h{left:0;right:0;top:50%;border-top:1px solid rgba(147,197,253,.12)}
    .axis.v{top:0;bottom:0;left:50%;border-left:1px solid rgba(147,197,253,.12)}
    .center{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:126px}
    .tile{display:flex;align-items:center;justify-content:center;aspect-ratio:1;border-radius:28%;border:1px solid rgba(255,255,255,.25);box-shadow:0 12px 26px rgba(0,0,0,.2);color:white}
    .tile svg,.tile img{display:block;width:56%;height:auto}.tile.lampa{background:#161c29;border-color:rgba(148,163,184,.25)}.tile.lampa img{width:62%}
    .tile.vk{background:linear-gradient(135deg,#3b82f6,#4f46e5)}
    .tile.android-mark,.tile.tv-mark{background:#10251c;border-color:rgba(52,168,83,.4)}
    .tile.android-mark img{width:70%}.tile.tv-mark{flex-direction:column;gap:4%}.tile.tv-mark img{width:62%}.tv-label{font-size:21px;font-weight:800;line-height:1;color:#a7f3d0}
    .tile.desktop-mark{display:grid;grid-template-columns:1fr 1.7fr 1fr;align-items:stretch;gap:6px;aspect-ratio:auto;background:none;border:0;box-shadow:none}
    .tile.desktop-mark .os{display:grid;place-items:center;min-width:0;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:12px}.tile.desktop-mark .os:not(.macos){aspect-ratio:1}.tile.desktop-mark .os img{width:69%;max-height:76%;object-fit:contain}.tile.desktop-mark .os.macos img{width:86%;max-height:none}
    .center.desktop{width:244px}.satellite.tv .tv-label{font-size:15px}.satellite.desktop{width:136px;left:36%;bottom:8%}.satellite.desktop .tile.desktop-mark{gap:4px}.satellite.desktop .os{border-radius:8px}
    .credit{position:absolute;left:56px;right:56px;bottom:20px;font-size:11px;line-height:1.4;color:#a8b7cc}

    .tile.browser-mark{background:#101e3c;gap:6px;border-color:rgba(147,197,253,.3)}.tile.browser-mark img{width:31%}
    .satellite{position:absolute;width:78px;text-align:center}.satellite span{display:block;margin-top:5px;color:#dbeafe;font-size:12px;font-weight:600;white-space:nowrap}
    .satellite.browser{left:18%;top:22%}.satellite.android{right:18%;top:21%}.satellite.tv{right:10%;bottom:23%}.satellite.desktop{left:36%;bottom:8%}.satellite.lampa{left:10%;bottom:25%}
    .caption{position:absolute;left:0;right:0;bottom:12%;text-align:center;font-size:30px;font-weight:800;letter-spacing:-.03em}
  </style><body><div class="left">${vk('#60a5fa')}<h1>VKify</h1><p class="subtitle">${subtitle}</p></div>
    <div class="art"><div class="dots"></div><div class="ring"></div><div class="ring inner"></div><div class="axis h"></div><div class="axis v"></div>
      <div class="center ${id === 'desktop' ? 'desktop' : ''}">${ecosystem ? tile('vk', vk('#fff')) : platformTilesById[id]}</div>
      ${ecosystem ? platformTiles : '<div class="caption">' + subtitle + '</div>'}
    </div>${androidVisible ? '<div class="credit">Android is a trademark of Google LLC. ' + androidAttribution + '</div>' : ''}</body></html>`
}

const browser = await puppeteer.launch({
  headless: true,
  ...(process.env.OG_CHROME_EXECUTABLE ? { executablePath: process.env.OG_CHROME_EXECUTABLE } : {}),
  args: ['--disable-background-networking', '--disable-sync', '--no-first-run', '--disable-extensions', '--host-resolver-rules=MAP * ~NOTFOUND'],
})
try {
  const page = await browser.newPage()
  await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 })
  const ids = (process.env.OG_PRODUCTS || 'lampa,ecosystem').split(',').map(id => id.trim()).filter(Boolean)
  if (!ids.length || ids.some(id => !Object.hasOwn(titles, id))) throw new Error('Unknown product OG group')
  for (const id of ids) {
    const file = id + '.png'
    await page.setContent(html(id), { waitUntil: 'load' })
    await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(image => image.decode())) })
    await page.screenshot({ path: local('public/og/products/' + file), type: 'png' })
    console.log('Generated', file)
  }
} finally {
  await browser.close()
}
