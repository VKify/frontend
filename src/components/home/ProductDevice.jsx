import { PlatformArtwork } from './ProductArtwork'

// Planned products use a flat device illustration, not an unreleased UI mock.
export default function ProductDevice({ product }) {
  return <div className="platform-device-hero"><PlatformArtwork product={product} /></div>
}
