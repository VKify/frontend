import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import prerender from '@prerenderer/rollup-plugin'
import { themes, themeIds } from './src/data/themes.js'
import { legacyWallpaperRedirects, WEB_WALLPAPER_GUIDE } from './src/data/legacyWallpaperRoutes.js'
import { news, newsSlugs } from './src/data/news.js'
import { changelog } from './src/data/changelog.js'
import { docsSlugs }    from './src/data/docs.js'

import { products } from './src/data/products.js'
import config from './src/config/index.js'
import { renderSitemap } from './scripts/site-sitemap.mjs'
import { homeNewsPreview, themePreviewSubset, HOME_THEME_IDS, WELCOME_THEME_IDS } from './scripts/home-news-preview.mjs'

const entryPreviews = {
  'virtual:vkify-home-news': homeNewsPreview(news),
  'virtual:vkify-home-palettes': themePreviewSubset(themes, HOME_THEME_IDS),
  'virtual:vkify-welcome-palettes': themePreviewSubset(themes, WELCOME_THEME_IDS, true),
}

if (config.app.version !== changelog[0]?.version) throw new Error('Public version differs from the latest changelog entry')

const pageErrors = new WeakMap()
let redirectOutputDirectory

const routes = [
  // Static pages
  '/', '/welcome', '/uninstall', '/browser/changelog', '/privacy', '/terms', '/firefox',
  '/themes', '/theme/', WEB_WALLPAPER_GUIDE, '/news', '/docs',
  ...changelog.map(({ version }) => `/browser/changelog/${version}`),
  ...products.map(product => product.href),
  // Docs sections
  ...products.map(({ id }) => `/docs/${id}`),
  ...docsSlugs.map(slug => `/docs/${slug}`),
  // Dynamic theme pages
  ...themeIds.map(id => `/themes/${id}`),
  // News posts
  ...newsSlugs.map(slug => `/news/${slug}`),
]

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'entry-preview-projections',
      resolveId(id) { return Object.hasOwn(entryPreviews, id) ? '\0' + id : null },
      load(id) { const key = id.slice(1); return id.startsWith('\0') && Object.hasOwn(entryPreviews, key) ? `export default ${JSON.stringify(entryPreviews[key])}` : null },
    },
    {
      name: 'legacy-page-redirects',
      configResolved(config) {
        // Respect an alternate build.outDir, including safe temporary builds.
        redirectOutputDirectory = resolve(config.root, config.build.outDir)
      },
      closeBundle() {
        writeFileSync(resolve(redirectOutputDirectory, 'sitemap.xml'), renderSitemap())
        const redirectPages = [
          ...['', ...changelog.map(({ version }) => '/' + version)].map(suffix => ({
            path: '/changelog' + suffix, target: '/browser/changelog' + suffix,
            preserveSearch: true, preserveHash: true,
          })),
          ...legacyWallpaperRedirects.map(redirect => ({ ...redirect, retired: true })),
        ]
        for (const { path, target, preserveSearch, preserveHash, retired } of redirectPages) {
          const directory = resolve(redirectOutputDirectory, '.' + path)
          const canonical = target.split('#')[0]
          const expression = JSON.stringify(target) + (preserveSearch ? ' + location.search' : '') + (preserveHash ? ' + location.hash' : '')
          mkdirSync(directory, { recursive: true })
          writeFileSync(resolve(directory, 'index.html'), `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>VKify</title>${retired ? '<meta name="robots" content="noindex">' : ''}<link rel="canonical" href="https://vkify.ru${canonical}"><script>location.replace(${expression})</script><meta http-equiv="refresh" content="0;url=${target}"></head><body><a href="${target}">VKify</a></body></html>`)
        }
      },
    },
  ],
  base: '/',
  build: {
    rollupOptions: {
      output: {
        // rolldown/Vite 8 requires manualChunks as a function (the object
        // form throws "manualChunks is not a function").
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (/[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/.test(id)) {
            return 'vendor'
          }
          if (id.includes('framer-motion')) return 'animations'
        },
      },
      plugins: [
        prerender({
          routes,
          renderer: '@prerenderer/renderer-puppeteer',
          rendererOptions: {
            maxConcurrentRoutes: 4,
            // This renderer version appends legacy Linux sandbox-disabling flags
            // to its top-level args. Explicit launchOptions override those args.
            launchOptions: {
              args: ['--disable-background-networking', '--disable-sync', '--no-first-run', '--disable-extensions'],
            },
            // The HTML snapshot only needs the local app and its route metadata.
            skipThirdPartyRequests: true,
            inject: { isPrerender: true },
            async pageSetup(page) {
              const browserArgs = page.browser().process()?.spawnargs
              if (!browserArgs?.length || browserArgs.some(arg => /^--(?:no-sandbox|disable-(?:setuid|namespace|seccomp-filter|gpu)-sandbox)(?:=|$)/.test(arg))) {
                throw new Error('Refusing to prerender with Chromium sandbox disabled')
              }
              const errors = []
              pageErrors.set(page, errors)
              await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }, { name: 'prefers-reduced-motion', value: 'reduce' }])
              await page.evaluateOnNewDocument(() => {
                try { localStorage.setItem('vkify-lang', 'ru'); localStorage.setItem('vkify-theme', 'dark') } catch {}
              })
              page.on('pageerror', error => errors.push(error.message))
            },
            async pageHandler(page, route) {
              try {
                const ready = await page.waitForFunction(
                  () => window.__VKIFY_PRERENDER_READY && document.head.querySelector('meta[property="og:title"]'),
                  { polling: 100, timeout: 30_000 },
                )
                                await ready.dispose()
                await page.evaluate(() => {
                  const root = document.getElementById('root')
                  root?.setAttribute('data-vkify-snapshot', location.pathname)
                  // Never bake the build's date into cached HTML. The inline
                  // season gate chooses the real date before the first paint.
                  document.documentElement.removeAttribute('data-new-year')
                })
              } catch (error) {
                const details = pageErrors.get(page).join('; ')
                throw new Error(`Could not prerender ${route}: ${details || error.message}`, { cause: error })
              }
            },
          },
        }),
      ],
    },
  },
})
