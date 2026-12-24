#!/usr/bin/env node
// VKify editorial social series — 1200×630, entirely local assets.
// Default: all products, fallback, released themes and news. Existing URLs stay stable.
// Filter with OG_PRODUCTS/OG_THEMES/OG_NEWS=comma-separated IDs (or all).
// OG_OUT_DIR may point to a separate evidence/staging directory (public-relative output).
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer'
import { build } from 'vite'
import react from '@vitejs/plugin-react'
import { themes } from '../src/data/themes.js'
import { products } from '../src/data/products.js'
import { news } from '../src/data/news.js'
import { ru } from '../src/i18n/locales/ru.js'
import { platformMarks, desktopPlatformIds, androidAttribution } from '../src/data/platformMarks.js'
import { legacyNewsOg } from './social-preview-manifest.mjs'
import { sha256, sourceHash, normalizedText, previewSourceInputs, artworkLock, verifyArtworkLock } from './og-artwork-lock.mjs'

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const esc=value=>String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
async function generate(){
  const local = (...parts) => path.join(root, ...parts)
  const output = path.resolve(process.env.OG_OUT_DIR || local('public'))
  const verify = process.argv.includes('--verify')
  const approvedLock = local('scripts', 'og-assets-lock.json')
  const assets = new Map()
  async function asset(relative) {
    if (!assets.has(relative)) {
      const ext = path.extname(relative).slice(1)
      let bytes = await fs.readFile(local('public', relative))
      if (ext === 'svg') bytes = Buffer.from(normalizedText(bytes.toString('utf8')))
      assets.set(relative, 'data:image/' + ({svg:'svg+xml',jpg:'jpeg'}[ext]||ext) + ';base64,' + bytes.toString('base64'))
    }
    return assets.get(relative)
  }
  const image = async (relative, klass='', alt='') => `<img class="${klass}" src="${await asset(relative)}" alt="${esc(alt)}">`
  const source = await fs.readFile(local('src/components/common/Logo.jsx'),'utf8')
  const paths = [...source.matchAll(/d="([^"]+)"/g)].map(([,d]) => d)
  if (paths.length!==2) throw Error('Review VKify logo source before rendering')
  const logo=(klass='')=>`<svg class="${klass}" viewBox="0 0 231 148" fill="currentColor" xmlns="http://www.w3.org/2000/svg">${paths.map(d=>`<path d="${d}"/>`).join('')}</svg>`
  const brand=`<div class="brand">${logo()}<span>VKify</span></div>`
  const mark = async (id, klass='')=>image(platformMarks[id].src.slice(1), klass)
  const desk = async ()=>`<div class="os-marks">${(await Promise.all(desktopPlatformIds.map(id=>mark(id,id)))).join('')}</div>`
  const device = async id => `<div class="device ${id}"><div class="device-screen">${id==='desktop'?await desk():await mark('android','android-head')}${id==='android-tv'?'<b class="tv-word">TV</b>':''}</div><div class="device-base"></div></div>`
  const [lampa,chrome,firefox,edge] = await Promise.all(['products/lampa/logo-icon.svg','browsers/chrome.svg','browsers/firefox.svg','browsers/edge.svg'].map(p=>image(p)))
  const browsers=`<div class="browsers">${chrome}${firefox}${edge}</div>`
  const credits = `Android is a trademark of Google LLC. ${androidAttribution}`
  const statuses=Object.fromEntries(products.map(p=>[p.id,ru.ecosystem.status[p.status]]))
  const productTitle=(id)=>id==='android'?'Android™':ru.ecosystem.platforms[id].name
  const head=(text, sub, options={})=>`<div class="copy ${options.className||''}">${options.eyebrow?`<div class="eyebrow">${esc(options.eyebrow)}</div>`:''}<h1 style="--title-size:${options.size||82}px">${text}</h1>${sub?`<p class="subtitle">${sub}</p>`:''}${options.extra||''}</div>`
  const svg=(draw, box='0 0 540 440')=>`<svg class="editorial-art" viewBox="${box}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${draw}</svg>`
  const productPages = {
    ecosystem: async () => ({kind:'ecosystem', category:'ЭКОСИСТЕМА', color:'#0876f4', mode:'paper', link:'vkify.ru', credit:credits,
      content:head('<em>Ваш</em> ВКонтакте.<br><i>Ваш выбор.</i>','Расширение, плагин и следующие платформы.',{size:66})+
      `<div class="ecosystem-map art"><div class="map-label">Уже доступно</div><div class="ready-row"><div class="map-card">${browsers}<strong>Браузеры</strong></div><div class="map-card">${lampa}<strong>Lampa</strong></div></div><div class="map-label future">Что дальше</div><div class="future-row">${(await Promise.all(['android','android-tv','desktop'].map(async id=>`<div class="map-future">${await device(id)}<strong>${esc(productTitle(id))}</strong><span>${esc(statuses[id])}</span></div>`))).join('')}</div></div>`}),
    browser: async () => ({kind:'browser',category:'РАСШИРЕНИЕ',color:'#0876f4',mode:'ink',link:'vkify.ru/browser',content:head('ВКонтакте,<br><i>по-вашему.</i>','Темы, меньше рекламы<br>и больше возможностей.',{extra:browsers,size:84})+
      `<div class="art browser-art"><div class="large-vk">${logo()}</div><div class="popup-frame">${await image('docs/view/overview.png','popup-shot','Снимок реального расширения VKify')}</div><div class="art-note">VKify · интерфейс расширения</div></div>`}),
    lampa: async () => ({kind:'lampa',category:'ПЛАГИН',color:'#ffc36c',mode:'ink',link:'vkify.ru/lampa',content:head('VK Видео<br><i>в Lampa.</i>','Фильмы, сериалы и телеканалы.',{size:87,extra:`<div class="logo-pair">${logo()}<span>×</span>${lampa}</div>`})+
      `<div class="art lampa-art"><div class="film-frame">${await image('products/lampa/example-2.webp','lampa-shot','Реальный интерфейс Lampa')}</div><div class="film-foot">Поиск и каталог VK Видео <span>Lampa</span></div></div>`}),
    android: async () => ({kind:'android',category:'ПЛАТФОРМЫ',color:'#84baff',mode:'ink',link:'vkify.ru/android',credit:credits,content:head('VKify для<br><i>Android<sup class="trademark">™</sup>.</i>','Отдельный клиент ВКонтакте.',{eyebrow:statuses.android,size:83})+
      `<div class="art platform-hero android-hero">${await device('android')}</div>`}),
    'android-tv': async () => ({kind:'android-tv',category:'ПЛАТФОРМЫ',color:'#a9c8ff',mode:'ink',link:'vkify.ru/android-tv',credit:credits,content:head('VKify для<br><i>Android<sup class="trademark">™</sup> TV.</i>','VK Видео на большом экране.',{eyebrow:statuses['android-tv'],size:78})+
      `<div class="art platform-hero tv-hero">${await device('android-tv')}</div>`}),
    desktop: async () => ({kind:'desktop',category:'ПЛАТФОРМЫ',color:'#80bbff',mode:'ink',link:'vkify.ru/desktop',content:head('VKify для<br><i>компьютеров.</i>','Windows · macOS · Linux',{eyebrow:statuses.desktop,size:66})+
      `<div class="art platform-hero desktop-hero">${await device('desktop')}</div>`}),
    fallback: async () => ({kind:'fallback',category:'VKIFY',color:'#0876f4',mode:'paper',link:'vkify.ru',content:head('Ваш VK.<br><i>Ваш стиль.</i>','Оформление и возможности ВКонтакте.',{size:92})+
      `<div class="art fallback-art"><div class="brand-cover">${logo()}</div><div class="color-spine"><span></span><span></span><span></span><span></span></div></div>`}),
  }
  // The releases are illustrated, not presented as historical screenshots.
  // Titles and date derive from the actual publication; no invented metrics.
  const NEWS = {
    'vkify-lampa-launch': ['VK Видео<br>в Lampa.','Новый плагин','#f6af65',async()=>`<div class="news-visual lampa-news">${lampa}<div class="lampa-news-frame">${await image('products/lampa/example-2.webp','lampa-shot','Интерфейс Lampa')}</div></div>`],
    'vkify-2-2-0':['Видео в деталях.','Кадры вместо обложек · меню · мини-плеер','#8ac7ff',()=>svg(`<rect x="36" y="58" width="466" height="304" rx="26" fill="#17283c" stroke="#90c7ff" stroke-width="2"/><rect x="56" y="78" width="342" height="194" rx="12" fill="#89c8ff"/><path d="M56 228 142 154 203 206 272 126 398 238v34H56z" fill="#215f9b"/><circle cx="328" cy="127" r="24" fill="#eff6ff"/><path d="m211 143 0 78 68-39z" fill="#fff"/><rect x="419" y="78" width="64" height="12" rx="6" fill="#d2e7fa"/><rect x="419" y="105" width="48" height="8" rx="4" fill="#6986a4"/><rect x="419" y="129" width="55" height="8" rx="4" fill="#6986a4"/><g fill="#315777"><rect x="56" y="286" width="104" height="55" rx="8"/><rect x="172" y="286" width="104" height="55" rx="8"/><rect x="288" y="286" width="104" height="55" rx="8"/></g><rect x="98" y="376" width="346" height="34" rx="17" fill="#90c7ff"/><circle cx="120" cy="393" r="6" fill="#142439"/><path d="M142 393h260" stroke="#4779a6" stroke-width="3"/><circle cx="252" cy="393" r="7" fill="#142439"/>`) ],
    'vkify-2-0-0':['Новый интерфейс.','Виджеты · темы · медиа','#7bbaff',()=>svg(`<rect x="46" y="42" width="448" height="356" rx="34" fill="#192b43" stroke="#8ac4ff" stroke-width="2"/><rect x="72" y="68" width="104" height="300" rx="18" fill="#25476c"/><g fill="#a8d1ff"><rect x="90" y="92" width="68" height="8" rx="4"/><rect x="90" y="125" width="45" height="8" rx="4"/><rect x="90" y="158" width="54" height="8" rx="4"/></g><rect x="196" y="68" width="270" height="135" rx="18" fill="#8bc6ff"/><circle cx="264" cy="136" r="45" fill="#1e4c85"/><path d="M264 105v32l24 15" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/><rect x="320" y="91" width="116" height="12" rx="6" fill="#24528a"/><rect x="320" y="120" width="86" height="10" rx="5" fill="#497faf"/><rect x="196" y="221" width="126" height="147" rx="18" fill="#4879af"/><rect x="340" y="221" width="126" height="147" rx="18" fill="#d2e7ff"/><path d="M220 310h77M364 310h77" stroke="#28496e" stroke-width="9" stroke-linecap="round"/>`) ],
    'music-visualizer-and-web-wallpapers-1-8-6':['Музыка<br>в движении.','Визуализатор · HTML-обои','#84c5ff',()=>svg(`<rect x="35" y="48" width="470" height="344" rx="28" fill="#173751" stroke="#7abefe" stroke-width="2"/><path d="M35 282c83-109 139-119 229-44 66 55 138 42 241-102V364q0 28-28 28H63q-28 0-28-28z" fill="#315d89"/><path d="M35 312c86-68 155-44 242 7 79 48 147 26 228-47v92q0 28-28 28H63q-28 0-28-28z" fill="#5b94c7"/><g fill="#d6ebff">${[52,88,140,96,164,215,132,82,160,119,74,45].map((h,i)=>`<rect x="${72+i*34}" y="${260-h/2}" width="19" height="${h}" rx="9"/>`).join('')}</g>`) ],
    'audio-ad-blocking-1-8-5':['Музыка<br>без рекламы.','Блокировка звуковой рекламы','#77d8b8',()=>svg(`<path d="M36 232h67l24-60 39 116 38-172 35 108h48M504 232h-72l-28-68-30 118-38-174-34 124h-25" stroke="#579b8a" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M270 65 402 111v107c0 84-68 135-132 164-64-29-132-80-132-164V111z" fill="#78d8b8" stroke="#baf5e2" stroke-width="3"/><path d="m209 218 43 43 80-87" stroke="#123b36" stroke-width="17" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`) ],
    'color-picker-and-polish':['Цвет.<br>До оттенка.','Палитра · живой предпросмотр','#9cdbbc',()=>svg(`<g transform="translate(40 48)"><rect width="460" height="344" rx="30" fill="#1d372e" stroke="#9cdbbc" stroke-width="2"/><rect x="26" y="26" width="300" height="292" rx="20" fill="#c6f4dd"/><path d="M26 246 326 90v208q0 20-20 20H46q-20 0-20-20z" fill="#6ba68b"/><path d="M26 260 195 318H46q-20 0-20-20z" fill="#2f6953"/><circle cx="214" cy="166" r="20" fill="none" stroke="#fff" stroke-width="7"/><g>${['#2f6953','#6ba68b','#c6f4dd','#8eabd6'].map((c,i)=>`<rect x="348" y="${28+i*76}" width="86" height="58" rx="13" fill="${c}"/>`).join('')}</g></g>`) ],
    equalizer:['Ваш звук.','10-полосный эквалайзер','#9fc5ff',()=>svg(`<rect x="36" y="58" width="468" height="310" rx="28" fill="#192e49" stroke="#8dc0ff" stroke-width="2"/><path d="M62 112h416M62 214h416M62 316h416" stroke="#325778" stroke-width="2" stroke-dasharray="4 8"/><g>${[158,119,103,158,196,222,184,150,122,142].map((y,i)=>`<path d="M${77+i*43} 94v238" stroke="#527b9f" stroke-width="6" stroke-linecap="round"/><rect x="${63+i*43}" y="${y+32}" width="28" height="15" rx="7.5" fill="#a6cfff"/>`).join('')}</g>`) ],
    'center-hub-and-autoplay':['Всё в одном<br>Центре.','Музыка · центр инструментов','#7dc0ff',()=>svg(`<rect x="67" y="65" width="406" height="304" rx="32" fill="#203f60" stroke="#8ac6ff" stroke-width="2"/><g fill="#89c4ff"><rect x="92" y="90" width="158" height="116" rx="17"/><rect x="268" y="90" width="180" height="116" rx="17"/><rect x="92" y="224" width="158" height="120" rx="17"/><rect x="268" y="224" width="180" height="120" rx="17"/></g><g stroke="#235686" stroke-width="13" stroke-linecap="round" fill="none"><path d="m165 121 0 46 36-23z" fill="#235686" stroke-width="4"/><path d="M325 133h48m-48 24h66m-211 106v50m-27-23h54"/><path d="M332 254v56m-19-20 19 20 19-20"/></g>`) ],
    'music-download':['Музыка<br>в MP3.','Треки · альбомы · плейлисты','#a8a9ff',()=>svg(`<circle cx="195" cy="215" r="140" fill="#242b52" stroke="#a8a9ff" stroke-width="3"/><circle cx="195" cy="215" r="102" fill="none" stroke="#56639e" stroke-width="2"/><circle cx="195" cy="215" r="76" fill="none" stroke="#56639e" stroke-width="2"/><circle cx="195" cy="215" r="40" fill="#a8a9ff"/><circle cx="195" cy="215" r="8" fill="#222b4d"/><path d="M302 102h107l66 66v164q0 20-20 20H302q-20 0-20-20V122q0-20 20-20z" fill="#adbcff"/><path d="M409 102v66h66" fill="#6072b5"/><path d="M382 195v58m-22-22 22 22 22-22" stroke="#27385e" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text x="378" y="309" font-family="Segoe UI,sans-serif" font-size="32" font-weight="800" text-anchor="middle" fill="#243760">MP3</text>`) ],
    'firefox-support':['Теперь<br>в Firefox.','VKify для браузера Mozilla','#ffba7d',async()=>`<div class="news-visual firefox-news">${firefox}<div class="firefox-word">Firefox</div></div>`],
  }
  function newsVersion(post){
    if(post.slug==='vkify-lampa-launch')return 'АНОНС'
    const match=post.translations.ru.title.match(/\b\d+\.\d+\.\d+\b/)||post.translations.ru.excerpt.match(/\b\d+\.\d+\.\d+\b/)||post.translations.ru.blocks[0]?.text?.match(/\b\d+\.\d+\.\d+\b/)
    return match?'РЕЛИЗ '+match[0]:''
  }
  const artCss = `
    *{box-sizing:border-box}html,body{margin:0;width:1200px;height:630px;overflow:hidden;font-family:Onest,Inter,"Segoe UI",Arial,sans-serif}
    .poster{position:relative;width:1200px;height:630px;overflow:hidden;background:var(--bg);color:var(--fg);font-synthesis:none;}
    .brand{position:absolute;left:64px;top:48px;display:flex;align-items:center;gap:12px;font-size:34px;font-weight:700;letter-spacing:-.025em;line-height:1}
    .brand svg{width:45px;height:29px;color:var(--accent)}
    .category{position:absolute;top:54px;right:64px;font-size:15px;letter-spacing:.13em;font-weight:700;color:var(--muted)}
    .footer{position:absolute;left:64px;right:64px;bottom:40px;display:flex;align-items:center;justify-content:space-between;font-size:18px;font-weight:650;color:var(--muted)}
    .footer:before{content:"";position:absolute;top:-18px;left:0;right:0;border-top:1px solid var(--rule)}
    .footer strong{font-weight:750;color:var(--fg)}
    .poster.has-credit .footer{bottom:72px}
    .poster.has-credit .art{bottom:120px}
    .credit{position:absolute;bottom:14px;left:64px;right:64px;font-size:16px;font-weight:500;line-height:1.28;color:var(--muted)}
    .copy{position:absolute;left:64px;top:144px;width:536px;z-index:2;display:flex;flex-direction:column;align-items:flex-start}
    .eyebrow{font-size:20px;letter-spacing:.005em;font-weight:750;color:var(--accent);margin-bottom:20px}
    h1{font-size:var(--title-size);letter-spacing:-.028em;line-height:1.07;font-weight:700;margin:0;max-width:100%;overflow-wrap:normal}
    h1 i{font-style:normal;color:var(--accent)} h1 .trademark{font-size:.46em;line-height:0;vertical-align:super;letter-spacing:0;margin-inline-start:.04em} h1 em{font-family:Georgia,serif;font-weight:700;font-style:italic;letter-spacing:-.035em}
    p.subtitle{font-size:25px;line-height:1.3;font-weight:520;letter-spacing:-.012em;margin:26px 0 0;color:var(--muted);max-width:480px}
    .art{position:absolute;left:630px;top:120px;right:64px;bottom:104px;display:grid;place-items:center}
    .browsers{display:flex;align-items:center;gap:14px}.browsers img{width:40px;height:40px;object-fit:contain}
    .copy>.browsers{margin-top:24px}
    .browser-art{top:105px;bottom:101px;overflow:hidden;background:#076fe6;border-radius:26px}
    .large-vk{position:absolute;top:17px;left:19px;color:#90c7ff;width:179px;height:115px;opacity:.78}.large-vk svg{width:100%;height:auto}
    .popup-frame{z-index:1;position:absolute;right:33px;top:24px;bottom:34px;width:334px;display:grid;place-items:center;overflow:hidden;border:1px solid #d5ecea;border-radius:13px;background:#fff}
    .popup-shot{width:100%;height:100%;object-fit:cover;object-position:top}
    .art-note{position:absolute;bottom:9px;left:20px;color:#d7eaff;font-size:13px;font-weight:500}
    .logo-pair{display:flex;align-items:center;gap:15px;margin-top:27px;font-size:24px;color:var(--muted)}
    .logo-pair svg{width:56px;color:var(--fg)}.logo-pair img{width:42px}
    .lampa-art{background:#e8a353;border-radius:26px;padding:24px;display:flex;flex-direction:column;justify-content:center;gap:18px}
    .film-frame{width:100%;border:5px solid #09101b;border-radius:12px;overflow:hidden;background:#0d1521}
    .lampa-shot{display:block;width:100%;height:auto;object-fit:contain}
    .film-foot{display:flex;align-items:center;justify-content:space-between;width:100%;color:#302015;font-size:17px;font-weight:750}
    .ecosystem-map{display:flex;flex-direction:column;justify-content:center;align-items:stretch;gap:12px;left:610px;top:106px;bottom:110px;background:#10243a;border-radius:27px;padding:22px}
    .map-label{font-size:18px;font-weight:750;color:#d9eaff}
    .ready-row{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
    .map-card{height:105px;background:#e2eeff;border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#142d4b}
    .map-card>img{width:39px;height:40px;object-fit:contain;filter:brightness(.2)}
    .map-card .browsers img{width:34px;height:34px}
    .map-card strong,.map-future strong{font-size:17px;font-weight:750}
    .map-label.future{margin-top:10px}
    .future-row{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}
    .map-future{background:#1d354f;border:1px solid #34516c;border-radius:14px;min-width:0;height:146px;padding:12px 4px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:#e3efff;text-align:center}
    .map-future>span{font-size:13px;line-height:1.15;font-weight:650;color:#b8d2ea}
    .map-future .device{height:65px;max-width:120px;width:90%;margin-bottom:7px;color:#7eb3e9}
    .map-future .device.android{width:auto;height:64px;aspect-ratio:9/17}
    .map-future .device-screen{border-width:1.5px;border-radius:5px;background:#152b44}
    .map-future .device.android .device-screen{border-radius:8px}
    .map-future .tv-word{font-size:9px;color:#d1e5fa}
    .map-future .device-base{height:4px;border-width:1.5px}
    .device{position:relative;width:90%;margin-bottom:22px;color:#a6d0ff}
    .device-screen{position:relative;display:grid;place-items:center;align-content:center;gap:6px;aspect-ratio:16/9;width:100%;height:100%;border:3px solid currentColor;background:#172b44;border-radius:15px;overflow:hidden}
    .device.android{width:auto;height:88%;aspect-ratio:9/17}.device.android .device-screen{aspect-ratio:9/17;border-radius:25px}
    .device.android .device-screen::before{content:"";position:absolute;top:10px;width:26%;height:4px;background:currentColor;border-radius:5px}
    .device.android .device-base{display:none}
    .android-head{width:60%;height:auto;display:block}
    .device.android-tv .android-head{width:42%}.tv-word{font-size:31px;color:#b9d8fa;line-height:1}
    .device-base{position:absolute;top:100%;height:16px;width:34%;left:33%;border:3px solid currentColor;border-top:0;border-radius:0 0 8px 8px}
    .device.desktop .device-screen{aspect-ratio:16/10}
    .os-marks{width:87%;display:grid;grid-template-columns:1fr 1.65fr 1fr;gap:8%;align-items:center;justify-items:center}
    .os-marks img{display:block;height:auto;object-fit:contain;max-width:100%}.os-marks .windows{width:85%}.os-marks .linux{width:84%}.os-marks .macos{width:100%;filter:invert(1)}
    .map-future .os-marks .macos{filter:invert(1)}
    .platform-hero{left:630px;top:108px;bottom:104px;overflow:hidden;border-radius:26px;background:#101f35}
    .platform-hero .device{z-index:1}
    .android-hero .device{height:83%;margin-bottom:0}
    .desktop-hero .device{width:89%}
    .fallback-art{overflow:hidden;grid-template-columns:1fr 70px;background:#0876f4;border-radius:30px}
    .brand-cover{display:grid;place-items:center;width:100%;height:100%;color:#fff}.brand-cover svg{width:69%}
    .color-spine{width:100%;height:100%;display:grid;grid-template-rows:repeat(4,1fr)}
    .color-spine span:nth-child(1){background:#a4ccff}.color-spine span:nth-child(2){background:#dcecff}.color-spine span:nth-child(3){background:#1d456e}.color-spine span:nth-child(4){background:#081b33}
    .theme .copy{top:136px;bottom:116px;justify-content:center;width:460px}
    .theme .copy h1{color:var(--fg);width:100%;overflow-wrap:normal;word-break:normal;line-height:1.02}
    .theme .copy p.subtitle{font-size:23px;margin-top:20px}
    .theme .eyebrow{font-size:17px;color:var(--muted);letter-spacing:.12em;text-transform:uppercase}
    .theme .palette{display:flex;gap:11px;width:100%;margin-top:31px}
    .swatch-item{flex:1;min-width:0;font-size:14px;color:var(--muted);font-weight:600;line-height:1.3}
    .swatch-item .sample{height:58px;border:1px solid var(--rule);border-radius:10px;margin-bottom:8px}
    .swatch-item b{display:block;font:600 16px Consolas,monospace;color:var(--fg);margin-top:3px}
    .theme-art{left:558px;right:64px;top:112px;bottom:105px;background:var(--theme-accent);padding:16px;border-radius:24px;display:flex;flex-direction:column;justify-content:center;gap:0}
    .theme-window{width:100%;height:100%;border:1px solid var(--rule);border-radius:12px;overflow:hidden;background:var(--theme-bg)}
    .theme-window-bar{height:32px;display:flex;align-items:center;gap:7px;background:var(--theme-bg);color:var(--preview-text);padding:0 12px;border-bottom:1px solid var(--rule);font-size:11px;font-weight:650}
    .theme-window-bar i{width:7px;height:7px;border-radius:50%;background:var(--preview-text);opacity:.60}
    .theme-window-bar span{margin:auto}
    #theme-preview{overflow:hidden;width:100%;height:calc(100% - 32px);pointer-events:none}
    .news .copy{top:137px;bottom:112px;justify-content:center;width:523px}
    .news .copy h1{line-height:1.03}
    .news .copy p.subtitle{font-size:24px;max-width:460px}
    .news .eyebrow{text-transform:uppercase;letter-spacing:.12em;font-size:19px}
    .news-art{left:625px;top:105px;right:64px;bottom:100px;border-radius:26px;background:#182b43;overflow:hidden}
    .editorial-art{width:100%;height:100%;display:block}
    .news-art[data-news-art="audio-ad-blocking-1-8-5"]{background:#193b36}.news-art[data-news-art="music-download"]{background:#302b50}.news-art[data-news-art="color-picker-and-polish"]{background:#d7eee1}.news-art[data-news-art="firefox-support"] .firefox-news{background:#f5d6b7}.news-art[data-news-art="firefox-support"] .firefox-word{color:#62351c}.news-visual{position:relative;display:grid;place-items:center;width:100%;height:100%}
    .firefox-news{background:#332c39;align-content:center;gap:20px}
    .firefox-news img{width:56%;max-height:275px}.firefox-word{font-size:34px;font-weight:750;color:#fce0c7}
    .lampa-news{padding:25px;background:#50381f;align-content:center;gap:20px}
    .lampa-news>img{width:65px;height:65px}
    .lampa-news-frame{border-radius:11px;overflow:hidden;border:4px solid #131c2a;width:100%}
  `;
  const RGB=c=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)]
  const luminance=c=>RGB(c).map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((s,n,i)=>s+n*[.2126,.7152,.0722][i],0)
  const contrast=(a,b)=>(Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05)
  function themePage(theme, index){
    const {bg,card,accent}=theme.preview
    const light=contrast(bg,'#f8fbff')<4.5
    const fg=light?'#101827':'#f8fbff'
    const muted=light?'#29374c':contrast(bg,'#c7d4e4')>=4.5?'#c7d4e4':fg
    const accentText=contrast(bg,accent)>=4.5?accent:fg
    const size=theme.name.length>16?61:theme.name.length>11?70:84
    const palette=`<div class="palette">${[['Фон',bg],['Карточки',card],['Акцент',accent]].map(([label,color])=>`<div class="swatch-item"><div class="sample" style="background:${color}"></div>${label}<b>${color.toUpperCase()}</b></div>`).join('')}</div>`
    return {kind:'theme',category:'ТЕМЫ VKIFY',mode:'custom',color:accentText,link:'vkify.ru/themes/'+theme.id,footer:`${String(index+1).padStart(2,'0')} / ${themes.length}`,bg,fg,muted,rule:light?'#b8c5d3':'#ffffff32',theme,content:head(esc(theme.name),'Тема оформления ВКонтакте.',{eyebrow:light?'Светлая тема':'Тёмная тема',size,extra:palette})+
      `<div class="art theme-art" style="--theme-accent:${accent};--theme-bg:${bg};--preview-text:${fg}"><div class="theme-window"><div class="theme-window-bar"><i></i><i></i><i></i><span>vk.com · превью темы</span></div><div id="theme-preview"></div></div></div>`}
  }
  function wrap(data){
    const paper=data.mode==='paper'
    const bg=data.bg||(paper?'#f5f8fc':'#101e31'),fg=data.fg||(paper?'#10213b':'#f5f9ff'),muted=data.muted||(paper?'#426280':'#b9cbdd'),rule=data.rule||(paper?'#cfdce9':'#34465b')
    return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><style>${artCss}</style></head><body><main class="poster ${data.kind}${data.credit?' has-credit':''}" style="--bg:${bg};--fg:${fg};--accent:${data.color};--muted:${muted};--rule:${rule}">${brand}<div class="category">${esc(data.category)}</div>${data.content}<div class="footer"><strong>${esc(data.link)}</strong><span>${esc(data.footer||'')}</span></div>${data.credit?`<div class="credit">${esc(data.credit)}</div>`:''}</main></body></html>`
  }
  const selection=(env,ids)=>{
    if(!env)return []
    const clean=env.split(',').map(s=>s.trim()).filter(Boolean)
    if(clean.length===1&&clean[0]==='all')return ids
    if(!clean.length||clean.some(id=>!ids.includes(id)))throw Error('Unknown OG selection: '+env)
    return [...new Set(clean)]
  }
  const explicit=!!(process.env.OG_THEMES||process.env.OG_PRODUCTS||process.env.OG_NEWS)
  if (verify && (explicit || process.env.OG_OUT_DIR)) throw Error('OG verification requires the complete committed artwork set')
  const productIds=explicit?selection(process.env.OG_PRODUCTS,Object.keys(productPages)):Object.keys(productPages)
  const themeIds=explicit?selection(process.env.OG_THEMES,themes.map(t=>t.id)):themes.map(t=>t.id)
  const newsIds=explicit?selection(process.env.OG_NEWS,news.map(p=>p.slug)):news.map(p=>p.slug)
  const defaults=productIds.length+themeIds.length+newsIds.length
  if(!defaults)throw Error('No social previews selected')
  const jobs=[]
  const supplied=[]
  for(const id of productIds)jobs.push({rel:id==='fallback'?'og-image.png':'og/products/'+id+'.png',data:await productPages[id]()})
  for(const id of themeIds){const index=themes.findIndex(t=>t.id===id);jobs.push({rel:'og/themes/'+id+'.png',data:themePage(themes[index],index)})}
  for(const id of newsIds){
    const post=news.find(p=>p.slug===id),spec=NEWS[id]
    if(!spec){
      if(process.env.OG_NEWS)throw Error('An explicit art direction is required for '+id)
      console.log('Keeping supplied news cover for',id)
      supplied.push(post.image.slice(1), ...(legacyNewsOg[id] ? [legacyNewsOg[id]] : []))
      continue
    }
    const [title,subtitle,color,art]=spec;
    const paper=id==='color-picker-and-polish'||id==='firefox-support';
    const mood=id==='color-picker-and-polish'?{bg:'#edf7f0',fg:'#142e27',muted:'#34594d',rule:'#b7d4c6',color:'#266c54'}:id==='firefox-support'?{bg:'#fff3e8',fg:'#322215',muted:'#765137',rule:'#dfc6ad',color:'#b54b13'}:id==='music-download'?{bg:'#201d39',fg:'#f7f5ff',muted:'#d0cdef',rule:'#494365'}:id==='audio-ad-blocking-1-8-5'?{bg:'#132b2a',fg:'#f0fff9',muted:'#b2d8ca',rule:'#33534e'}:{};
    const cover=post.image.slice(1)
    const wordCount=title.replace(/<br>/g,' ').length
    const aliases=legacyNewsOg[id]?[legacyNewsOg[id]]:[]
    jobs.push({rel:cover,aliases,data:{kind:'news',category:'НОВОСТИ',mode:paper?'paper':'ink',color,...mood,link:'vkify.ru/news',footer:post.date,content:head(title,esc(subtitle),{eyebrow:newsVersion(post),size:wordCount>18?68:80})+`<div class="art news-art" data-news-art="${id}">${await art()}</div>`}})
  }
  let bundle, previewInputs = []
  if(themeIds.length){
    const fingerprint = {
      name: 'fingerprint-og-theme-inputs',
      async generateBundle() { previewInputs = await previewSourceInputs(root, [...this.getModuleIds()]) },
    }
    const result=await build({configFile:false,plugins:[react(), fingerprint],define:{'process.env.NODE_ENV':JSON.stringify('production')},build:{write:false,minify:true,lib:{entry:local('scripts/og-theme-preview.jsx'),name:'VkifyOgThemePreview',formats:['iife']},rollupOptions:{output:{inlineDynamicImports:true}}},logLevel:'warn'})
    const output=Array.isArray(result)?result[0].output:result.output
    bundle=output.find(x=>x.type==='chunk')?.code
    if(!bundle)throw Error('No site theme preview bundle generated')
  }
  // Lock the actual computed HTML, local assets, generator and theme source graph.
  // The committed raster files are authoritative: deployments verify bytes instead
  // of repainting the same artwork with different operating-system fonts.
  const artworkPaths = [...jobs.flatMap(job => [job.rel, ...(job.aliases || [])]), ...supplied]
  const inputSha256 = sha256(JSON.stringify({
    generator: await sourceHash(fileURLToPath(import.meta.url)),
    lockHelper: await sourceHash(local('scripts', 'og-artwork-lock.mjs')),
    dependencyLock: await sourceHash(local('package-lock.json')),
    previewInputs,
    jobs: jobs.map(job => [job.rel, job.aliases || [], sha256(wrap(job.data))]),
    supplied,
  }))
  const suppliedPaths = new Set(supplied)
  const currentLock = () => artworkLock(inputSha256, artworkPaths, rel => suppliedPaths.has(rel) ? local('public', rel) : path.join(output, rel))
  if (verify) {
    const current = await currentLock()
    verifyArtworkLock(JSON.parse(await fs.readFile(approvedLock, 'utf8')), current)
    console.log(`Verified ${artworkPaths.length} committed social artwork files against their actual rendering inputs and SHA-256 lock.`)
    return
  }
  const browser=await puppeteer.launch({headless:true,
    ...(process.env.OG_CHROME_EXECUTABLE?{executablePath:process.env.OG_CHROME_EXECUTABLE}:{}),
    args:['--disable-background-networking','--disable-sync','--no-first-run','--disable-extensions','--host-resolver-rules=MAP * ~NOTFOUND']})
  // Generate a complete selected batch before replacing any existing image.
  const images=[]
  try{
    const page=await browser.newPage()
    await page.setViewport({width:1200,height:630,deviceScaleFactor:1})
    await page.setRequestInterception(true)
    page.on('request',req=>req.url().startsWith('data:')||req.url().startsWith('about:')?req.continue():req.abort())
    let errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    for(const job of jobs){
      errors=[]
      await page.setContent(wrap(job.data),{waitUntil:'load'})
      if(job.data.theme){
        await page.evaluate(code=>{Object.defineProperty(navigator,'language',{value:'ru-RU',configurable:true});new Function(code)()},bundle)
        if(errors.length)throw Error('Theme preview initialization: '+errors.join('; '));
        await page.evaluate(({bg,accent,name})=>window.renderVkifyOgPreview({bg,accent,name}),{...job.data.theme.preview,name:job.data.theme.name})
        await page.waitForFunction(()=>document.querySelector('#theme-preview > div > div')?.getBoundingClientRect().width>0)
      }
      await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(img=>img.decode()));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))})
      if(job.data.theme)await page.evaluate(()=>{const h=document.querySelector('h1');let size=parseFloat(getComputedStyle(h).fontSize);while(h.scrollWidth>h.clientWidth+1&&size>45)h.style.setProperty('--title-size',(--size)+'px')});
      const layout=await page.evaluate(()=>{
        const rect=s=>document.querySelector(s).getBoundingClientRect(),c=rect('.copy'),f=rect('.footer'),a=rect('.art'),h=rect('h1'),b=rect('.brand'),cat=rect('.category'),sub=rect('.subtitle'),credit=document.querySelector('.credit')
        const over=[...document.querySelectorAll('h1,.subtitle,.eyebrow,.footer,.map-future strong,.map-future>span')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.textContent,e.clientWidth,e.scrollWidth,e.clientHeight,e.scrollHeight]); const titleRange=document.createRange();titleRange.selectNodeContents(document.querySelector('h1'));const titleBounds=titleRange.getBoundingClientRect();const textFits=over.length===0&&titleBounds.bottom<=sub.top&&titleBounds.right<=a.left
        return {ok:c.left>=60&&c.right<=a.left+1&&c.bottom<=f.top-17&&h.width>0&&sub.width>0&&b.right<cat.left&&a.right<=1137&&a.bottom<=f.top-17&&textFits&&(!credit||(credit.getBoundingClientRect().bottom<=630&&credit.getBoundingClientRect().top>=f.bottom+6&&parseFloat(getComputedStyle(credit).fontSize)>=16&&credit.scrollWidth<=credit.clientWidth+1)),copy:[c.x,c.y,c.width,c.height],art:[a.x,a.y,a.width,a.height],footer:f.top,textFits,over,credit:credit?.getBoundingClientRect().bottom}
      })
      if(errors.length||!layout.ok)throw Error(job.rel+' layout or render failed '+JSON.stringify({layout,errors}))
      const webp=job.rel.endsWith('.webp')
      const buffer=await page.screenshot({type:webp?'webp':'png',...(webp?{quality:92}:{}),captureBeyondViewport:false})
      images.push({rel:job.rel,buffer})
      for(const alias of job.aliases||[])images.push({rel:alias,buffer})
      console.log('Rendered',job.rel)
    }
  }finally{await browser.close()}
  for(const {rel,buffer} of images){const dest=path.join(output,rel);await fs.mkdir(path.dirname(dest),{recursive:true});await fs.writeFile(dest,buffer)}
  console.log(`Generated ${jobs.length} distinct social previews + ${images.length-jobs.length} legacy aliases at ${output}`)
  if (!explicit) {
    const lockPath = output === local('public') ? approvedLock : path.join(output, 'og-assets-lock.json')
    await fs.writeFile(lockPath, JSON.stringify(await currentLock(), null, 2) + '\n')
    console.log('Updated complete social artwork lock:', lockPath)
  } else {
    console.log('Partial generation: the complete artwork lock is unchanged. Run the full generator before committing changed artwork.')
  }
}
await generate()
