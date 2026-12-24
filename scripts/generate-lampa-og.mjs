#!/usr/bin/env node
// Compatibility entry point: use the same editorial renderer as all other OG.
// OG_PRODUCTS=android,android-tv,desktop,ecosystem node scripts/generate-lampa-og.mjs
process.env.OG_PRODUCTS ||= 'lampa,ecosystem'
await import('./generate-og.js')
