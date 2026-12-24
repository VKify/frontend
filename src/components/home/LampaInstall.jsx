import { useState } from 'react'
import { BookOpen, Copy, Network, AlertTriangle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ProductMark } from './ProductArtwork'
import { useTranslation } from '../../i18n'
export const lampaPluginUrl = 'https://vkify.ru/plugins/vkify.js'
export default function LampaInstall() {
 const {lang}=useTranslation();const t=(ru,en)=>lang==='ru'?ru:en
 const [status,setStatus]=useState('')
 return <section id="lampa-install" className="mx-auto max-w-7xl scroll-mt-28 px-4 py-20 sm:px-6 lg:px-8">
  <div className="rounded-3xl border border-orange-500/25 bg-gradient-to-br from-orange-500/10 to-transparent p-6 sm:p-10">
   <h2 className="font-display text-3xl font-bold sm:text-4xl">{t('Установка','Installation')}</h2>
   <p className="mt-4 text-gray-600 dark:text-gray-400">{t('На Android: Настройки → Расширения → Добавить плагин. Вставьте ссылку, отключите прежний VKify (если установлен) и перезапустите Lampa.','On Android: Settings → Extensions → Add plugin. Paste the URL, disable any older VKify and restart Lampa.')}</p>
   <div className="my-7 flex flex-col items-stretch gap-3 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-950 sm:flex-row sm:items-center">
    <a href="/plugins/vkify.js" className="min-w-0 w-full break-words font-mono text-sm text-orange-600 dark:text-orange-300 sm:w-auto sm:flex-1">{lampaPluginUrl}</a>
    <button onClick={async()=>{try{await navigator.clipboard.writeText(lampaPluginUrl);setStatus(t('Скопировано','Copied'))}catch{setStatus(t('Скопируйте ссылку вручную','Copy the link manually'))}}} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-3 text-sm font-semibold text-white sm:w-auto sm:shrink-0"><Copy className="size-4"/>{t('Копировать','Copy')}</button>
   </div>
   <p role="status" className="mt-2 text-xs text-orange-500">{status}</p>
   <div className="mt-5 grid gap-3 sm:grid-cols-2">
    <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
     <h3 className="flex items-center gap-2.5 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
      <span className="flex shrink-0 gap-1"><span className="w-7"><ProductMark product={{ id: 'android' }} /></span><span className="w-7"><ProductMark product={{ id: 'android-tv' }} /></span></span>
      Android / Android TV
     </h3>
     <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-400">{t('Приложение с мостом Lampa 16+ работает напрямую, без прокси.', 'Apps with the Lampa 16+ bridge connect directly, without a proxy.')}</p>
    </div>
    <div className="rounded-xl border border-orange-500/20 bg-orange-500/5 p-4">
     <h3 className="flex items-center gap-2.5 text-sm font-semibold text-orange-700 dark:text-orange-300">
      <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-orange-500/10"><Network className="size-4" aria-hidden="true" /></span>
      {t('Остальные платформы', 'Other platforms')}
     </h3>
     <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-400">{t('Нужна персональная ссылка от сервера VKify или прокси на компьютере. Общего прокси нет.', 'Use a personal URL from a VKify server or a local computer proxy. No shared proxy is provided.')}</p>
    </div>
   </div>
   <div className="mt-5 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5">
    <h3 className="flex items-center gap-2 font-semibold text-amber-800 dark:text-amber-300"><AlertTriangle className="size-5 shrink-0" />{t('Для полного каталога нужен российский IP', 'A Russian IP is required for the full catalogue')}</h3>
    <p className="mt-3 text-sm leading-relaxed text-gray-600 dark:text-gray-400">{t('Без прокси — исходящий IP устройства. С прокси — IP VPS или компьютера с прокси, не телевизора. При зарубежном IP вместо каталога появится пояснение, поиск останется доступен.', 'Without a proxy, this is the device’s outgoing IP. With a proxy, it is the VPS or proxy computer’s IP, not the TV’s. A foreign IP replaces the catalogue with a notice; search remains available.')}</p>
   </div>
   <Link to="/docs/lampa" className="mt-6 inline-flex items-center gap-2 font-semibold text-orange-600 hover:underline dark:text-orange-400"><BookOpen className="size-5" />{t('Инструкция для Android, Smart TV и компьютера', 'Instructions for Android, Smart TV and computers')}</Link>

  </div>
 </section>
}
