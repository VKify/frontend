import { DOCS } from './docs.js'
import { lampaDocs } from './lampaDocs.js'
import { WEB_WALLPAPER_GUIDE } from './webWallpaperGuide.js'

// A small, local index built from the same content and anchors that render the
// guides. Search works in either language without a request or stored query.
const pages = [...DOCS, lampaDocs, WEB_WALLPAPER_GUIDE]
const languages = ['ru', 'en']
const localized = (entry, field) => Object.fromEntries(languages.map(lang => [lang, (entry[lang] || entry.ru)[field]]))
export const docsSearchIndex = pages.flatMap(doc => {
  const page = localized(doc, 'nav')
  const pathname = '/docs/' + doc.slug
  const entries = [{ id: doc.slug, pathname, title: localized(doc, 'title'), aliases: Object.values(page), page, kind: 'page' }]
  for (const feature of doc.features) {
    const title = localized(feature, 'title')
    const href = pathname + '#' + feature.anchor
    entries.push({ id: href, pathname: href, title, page, kind: 'section' })
    const count = Math.max(...languages.map(lang => feature[lang]?.items?.length || 0))
    for (let i = 0; i < count; i++) {
      const item = Object.fromEntries(languages.map(lang => [lang, (feature[lang]?.items?.[i] || feature.ru.items?.[i] || feature.en.items?.[i])?.title]))
      if (item.ru || item.en) entries.push({
        id: href + ':item:' + i, pathname: href, title: { ru: item.ru || item.en, en: item.en || item.ru },
        page, section: title, kind: 'item',
      })
    }
  }
  return entries
})

const normalize = value => String(value || '').toLocaleLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

export function searchDocs(query, lang, limit = 10) {
  const needle = normalize(query)
  if (!needle) return { matches: [], total: 0 }
  const tokens = needle.split(' ')
  const score = entry => {
    const names = [...Object.values(entry.title), ...(entry.aliases || [])].map(normalize)
    const context = [...Object.values(entry.page), ...Object.values(entry.section || {})].map(normalize).join(' ')
    const best = Math.max(...names.map(name => {
      if (name === needle) return 100
      if (name.startsWith(needle)) return 80
      if (name.includes(needle)) return 65
      if (tokens.every(token => name.includes(token))) return 50
      if (tokens.some(token => name.includes(token)) && tokens.every(token => (name + ' ' + context).includes(token))) return 30
      return 0
    }))
    return best ? best + (normalize(entry.title[lang]).includes(needle) ? 2 : 0) : 0
  }
  const results = docsSearchIndex.map(entry => ({ entry, rank: score(entry) }))
    .filter(result => result.rank > 0).sort((a, b) => b.rank - a.rank)
  return { matches: results.slice(0, limit).map(result => result.entry), total: results.length }
}
