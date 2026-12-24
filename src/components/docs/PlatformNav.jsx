import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from '../../i18n'
import { ProductMark, markWidth } from '../home/ProductArtwork'

export default function PlatformNav({ active }) {
  const { lang } = useTranslation()
  const nav = useRef(null)
  useEffect(() => {
    const strip = nav.current, item = strip?.querySelector('[aria-current=page]')
    if (!strip || !item) return
    const box = strip.getBoundingClientRect(), selected = item.getBoundingClientRect()
    const shift = selected.left < box.left ? selected.left - box.left : selected.right > box.right ? selected.right - box.right : 0
    if (shift) strip.scrollTo({ left: strip.scrollLeft + shift, behavior: 'instant' })
  }, [active, lang])
  const platforms = [['browser', lang === 'ru' ? 'Расширение' : 'Extension'], ['lampa', 'Lampa'], ['android', 'Android'], ['android-tv', 'Android TV'], ['desktop', lang === 'ru' ? 'Компьютеры' : 'Desktop']]
  return (
    <nav ref={nav} aria-label={lang === 'ru' ? 'Платформы' : 'Platforms'} className="mb-8 flex gap-1 overflow-x-auto border-b border-gray-200 pb-3 dark:border-gray-800">
      {platforms.map(([id, title]) => <Link key={id} to={'/docs/' + id} aria-current={active === id ? 'page' : undefined} className={'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-blue-500 ' + (active === id ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400' : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-900')}><span className={markWidth({ id }, "w-7 shrink-0", "w-28 shrink-0")}><ProductMark product={{ id }} /></span>{title}</Link>)}
    </nav>
  )
}
