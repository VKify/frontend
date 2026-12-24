import Logo from '../common/Logo'
import BrowserLogo from '../common/BrowserLogo'
import { products } from '../../data/products'
import { platformMarks, desktopPlatformIds } from '../../data/platformMarks'
import { useTranslation } from '../../i18n'

export function markWidth(product, single, desktop = 'w-28') {
  return product.id === 'desktop' ? desktop : single
}

function PlatformImage({ id, className = '' }) {
  const { src, width, height } = platformMarks[id]
  return <img data-platform-logo={id} src={src} width={width} height={height} alt="" draggable={false} className={'block h-auto object-contain ' + className} />
}

export function ProductMark({ product }) {
  if (product.id === 'desktop') return (
    <span data-product-mark="desktop" role="img" aria-label="Windows, macOS, Linux" className="grid w-full grid-cols-[1fr_1.7fr_1fr] items-stretch gap-1">
      {desktopPlatformIds.map(id => (
        <span key={id} className={'grid min-w-0 place-items-center rounded-lg border border-slate-200 bg-white dark:border-slate-600 dark:bg-slate-100 ' + (id === 'macos' ? '' : 'aspect-square')}>
          <PlatformImage id={id} className={id === 'macos' ? 'w-[86%]' : 'w-[69%] max-h-[76%]'} />
        </span>
      ))}
    </span>
  )
  // The Android head is the original flat artwork. TV is a separate plain
  // device label, not a reconstruction of Google's restricted wordmark.
  if (product.id === 'android' || product.id === 'android-tv') return (
    <span aria-hidden="true" data-product-mark={product.id} className="relative grid aspect-square w-full place-items-center rounded-[28%] border border-emerald-500/25 bg-emerald-50 dark:bg-[#10251c]" style={{ containerType: 'inline-size' }}>
      {product.id === 'android' ? <PlatformImage id="android" className="w-[70%]" /> : (
        <span className="flex w-full flex-col items-center justify-center gap-[5cqw]">
          <PlatformImage id="android" className="w-[62%]" />
          <span data-platform-tv-label className="font-bold leading-none tracking-wide text-emerald-800 dark:text-emerald-200" style={{ fontSize: 'clamp(7px, 23cqw, 24px)' }}>TV</span>
        </span>
      )}
    </span>
  )
  if (product.id === 'lampa') {
    return (
      <span aria-hidden="true" data-product-mark="lampa" className="grid aspect-square w-full place-items-center rounded-[28%] border border-slate-400/25 bg-[#161c29] shadow-lg">
        <img src="/products/lampa/logo-icon.svg" alt="" width="110" height="104" draggable={false} className="block h-auto w-[62%]" />
      </span>
    )
  }
  return (
    <span aria-hidden="true" data-product-mark="browser" className="grid aspect-square w-full place-items-center rounded-[28%] border border-white/25 bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg">
      <Logo className="w-[56%]" />
    </span>
  )
}

const positions = [
  'left-[18%] top-[22%]',
  'right-[18%] top-[21%]',
  'right-[10%] bottom-[23%]',
  'left-[36%] bottom-[8%]',
  'left-[10%] bottom-[25%]',
]

export default function ProductArtwork({ product }) {
  const { t } = useTranslation()
  return (
    <div aria-hidden="true" className="relative isolate mx-auto aspect-[6/5] w-full max-w-xl overflow-hidden rounded-[2rem] border border-blue-400/20 bg-[#080e22] text-white shadow-2xl shadow-blue-950/25">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#174799,transparent_72%)]" />
      <div className="absolute inset-0 opacity-30 [background-image:radial-gradient(#93c5fd_1px,transparent_1px)] [background-size:22px_22px]" />
      <div className="absolute inset-[13%] rounded-[50%] border border-blue-300/20" />
      <div className="absolute inset-[26%] rounded-[50%] border border-blue-300/20" />
      <div className="absolute inset-x-0 top-1/2 border-t border-blue-300/10" />
      <div className="absolute inset-y-0 left-1/2 border-l border-blue-300/10" />

      <div className="absolute inset-0 grid place-items-center">
        <div className={'grid place-items-center ' + (product?.id === 'desktop' ? 'w-[50%]' : 'w-[26%]')}>
          <ProductMark product={product || products[0]} />
        </div>
      </div>

      {product ? (
        <div className="absolute inset-x-0 bottom-[12%] text-center font-display text-lg font-bold sm:text-3xl">
          {t(product.labelKey)}
        </div>
      ) : products.map((platform, index) => (
        <div key={platform.id} className={`absolute flex flex-col items-center gap-1 ${platform.id === "desktop" ? "w-[28%]" : "w-[16%]"} ${positions[index]}`}>
          {platform.id === 'browser' ? (
            <div className="flex aspect-square w-full items-center justify-center gap-1 rounded-[28%] border border-blue-300/30 bg-[#101e3c] shadow-lg">
              <BrowserLogo name="chrome" className="w-[33%]" />
              <BrowserLogo name="firefox" className="w-[33%]" />
            </div>
          ) : <ProductMark product={platform} />}
          <span className="whitespace-nowrap text-[10px] font-medium text-blue-100 sm:text-xs">{t('ecosystem.platforms.' + platform.id + '.shortName')}</span>
        </div>
      ))}
    </div>
  )
}
