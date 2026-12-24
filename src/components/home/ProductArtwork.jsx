import Logo from '../common/Logo'
import { platformMarks, desktopPlatformIds } from '../../data/platformMarks'

function PlatformImage({ id, className = '' }) {
  const { src, width, height } = platformMarks[id]
  return <img data-platform-logo={id} src={src} width={width} height={height} alt="" draggable={false} className={'platform-brand-image ' + className} />
}

// Equal optical slot for compact navigation and cards. Artwork uses the same
// marks at a different scale, without introducing more branded containers.
export function ProductMark({ product, artwork = false }) {
  const id = product.id
  const desktop = id === 'desktop'
  const android = id === 'android' || id === 'android-tv'
  return (
    <span data-product-mark={id} data-mark-artwork={artwork || undefined}
      role={desktop ? 'img' : undefined}
      aria-label={desktop ? 'Windows, macOS, Linux' : undefined}
      aria-hidden={desktop ? undefined : 'true'}
      className="platform-brand">
      {desktop ? <span className="platform-brand-desktop">{desktopPlatformIds.map(os => <PlatformImage key={os} id={os} />)}</span>
        : android ? <span className="platform-brand-android"><PlatformImage id="android" />{id === 'android-tv' && <span data-platform-tv-label>TV</span>}</span>
        : id === 'lampa' ? <img src="/products/lampa/logo-icon.svg" alt="" width="110" height="104" draggable={false} className="platform-brand-lampa" />
        : <Logo className="platform-brand-vk" />}
    </span>
  )
}

// Flat device illustration: a visual identifier, never a fictional UI or
// release screenshot. The exact platform marks are shared with the navigation.
export function PlatformArtwork({ product }) {
  return (
    <div data-platform-artwork={product.id} className="platform-artwork" aria-hidden="true">
      <div className="platform-artwork-field">
        <div className="platform-artwork-guide" />
        <div className="platform-artwork-device">
          <div className="platform-artwork-screen">
            <ProductMark product={product} artwork />
          </div>
          <div className="platform-artwork-stand" />
        </div>
      </div>
    </div>
  )
}
