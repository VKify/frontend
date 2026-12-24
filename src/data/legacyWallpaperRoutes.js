// The site catalog was retired, but old product/popup links must keep working.
// These IDs are historical redirect paths only, not a wallpaper catalog.
// Direct assets in public/wallpapers/** remain available to existing settings.
export const BACKGROUND_DOC = '/docs/view#custom_background'
export const WEB_WALLPAPER_GUIDE = '/docs/web-wallpapers'

const legacyIds = [
  'gargantua-black', 'leon-porsche', 'rainbow-matrix', 'neon-waves',
  'warp-starfield', 'aurora-flow', 'particle-constellation', 'cyber-grid',
  'fluid-orbs', 'midnight-fireflies', 'plasma-rings',
]

export const legacyWallpaperRedirects = [
  { path: '/wallpapers', target: BACKGROUND_DOC },
  { path: '/wallpapers/guide', target: WEB_WALLPAPER_GUIDE, preserveHash: true },
  ...legacyIds.map(id => ({ path: '/wallpapers/' + id, target: BACKGROUND_DOC })),
]
