#!/usr/bin/env node
// Regenerate only the two product previews containing the Lampa platform mark.
// OG_CHROME_EXECUTABLE can point to an existing Chromium/Chrome on the build host.
// All artwork inputs are local, including the original SVG from Lampa.
import puppeteer from 'puppeteer'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Monitor, Tv } from 'lucide-react'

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
const android = '<svg viewBox="0 0 32 32" fill="#fff"><path d="m8 6 2 4m14-4-2 4" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M2 24a14 14 0 0 1 28 0v2H2z"/><circle cx="10" cy="18" r="1.5" fill="#047857"/><circle cx="22" cy="18" r="1.5" fill="#047857"/></svg>'
const tile = (kind, contents) => '<div class="tile ' + kind + '">' + contents + '</div>'
const lampaTile = tile('lampa', '<img src="' + lampaLogo + '" alt=""/>')
const satellite = (position, contents, label) => '<div class="satellite ' + position + '">' + contents + '<span>' + label + '</span></div>'
const platformTiles = [
  satellite('browser', tile('browser-mark', '<img src="' + chromeLogo + '" alt=""/><img src="' + firefoxLogo + '" alt=""/>'), 'Браузер'),
  satellite('android', tile('android-mark', android), 'Android'),
  satellite('lampa', lampaTile, 'Lampa'),
  satellite('tv', tile('tv-mark', renderToStaticMarkup(createElement(Tv, { strokeWidth: 1.8 }))), 'Android TV'),
  satellite('desktop', tile('desktop-mark', renderToStaticMarkup(createElement(Monitor, { strokeWidth: 1.8 }))), 'Desktop'),
].join('')

function html(ecosystem) {
  const subtitle = ecosystem ? 'Экосистема для ВКонтакте' : 'Плагин для Lampa'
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
    .tile.vk{background:linear-gradient(135deg,#3b82f6,#4f46e5)}.tile.android-mark{background:linear-gradient(135deg,#34d399,#0d9488)}
    .tile.tv-mark{background:linear-gradient(135deg,#8b5cf6,#4f46e5)}.tile.desktop-mark{background:linear-gradient(135deg,#22d3ee,#2563eb)}
    .tile.browser-mark{background:#101e3c;gap:6px;border-color:rgba(147,197,253,.3)}.tile.browser-mark img{width:31%}
    .satellite{position:absolute;width:78px;text-align:center}.satellite span{display:block;margin-top:5px;color:#dbeafe;font-size:12px;font-weight:600;white-space:nowrap}
    .satellite.browser{left:18%;top:22%}.satellite.android{right:18%;top:21%}.satellite.tv{right:10%;bottom:23%}.satellite.desktop{left:43%;bottom:8%}.satellite.lampa{left:10%;bottom:25%}
    .caption{position:absolute;left:0;right:0;bottom:12%;text-align:center;font-size:30px;font-weight:800;letter-spacing:-.03em}
  </style><body><div class="left">${vk('#60a5fa')}<h1>VKify</h1><p class="subtitle">${subtitle}</p></div>
    <div class="art"><div class="dots"></div><div class="ring"></div><div class="ring inner"></div><div class="axis h"></div><div class="axis v"></div>
      <div class="center">${ecosystem ? tile('vk', vk('#fff')) : lampaTile}</div>
      ${ecosystem ? platformTiles : '<div class="caption">Плагин для Lampa</div>'}
    </div></body></html>`
}

const browser = await puppeteer.launch({
  headless: true,
  ...(process.env.OG_CHROME_EXECUTABLE ? { executablePath: process.env.OG_CHROME_EXECUTABLE } : {}),
  args: ['--disable-background-networking', '--disable-sync', '--no-first-run', '--disable-extensions', '--host-resolver-rules=MAP * ~NOTFOUND'],
})
try {
  const page = await browser.newPage()
  await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 })
  for (const [file, ecosystem] of [['lampa.png', false], ['ecosystem.png', true]]) {
    await page.setContent(html(ecosystem), { waitUntil: 'load' })
    await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(image => image.decode())) })
    await page.screenshot({ path: local('public/og/products/' + file), type: 'png' })
    console.log('Generated', file)
  }
} finally {
  await browser.close()
}
