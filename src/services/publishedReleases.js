// GitHub is the public source of future releases, not a replacement for the
// maintained, bilingual site archive. Never use release-supplied URLs or HTML.
export const RELEASES_API = 'https://api.github.com/repos/VKify/vkify-extension/releases'
export const RELEASES_WEB = 'https://github.com/VKify/vkify-extension/releases'
const PAGE_SIZE = 30
const MAX_PAGES = 10
const MAX_BODY = 65_536
const CACHE_KEY = 'vkify-public-release-notes-v1'
const CACHE_TTL = 15 * 60 * 1000
const MAX_STALE = 7 * 24 * 60 * 60 * 1000
const MAX_RESULTS = 240

export function stableVersion(tag) {
  if (typeof tag !== 'string' || !/^v?(?:0|[1-9]\d{0,5})\.(?:0|[1-9]\d{0,5})\.(?:0|[1-9]\d{0,5})$/.test(tag)) return null
  return tag.replace(/^v/, '')
}
export function compareVersions(a, b) {
  const left = a.split('.').map(Number), right = b.split('.').map(Number)
  for (let i = 0; i < 3; i++) if (left[i] !== right[i]) return right[i] - left[i]
  return 0
}

// Validate response metadata before it reaches the UI or cache. Only store
// the small public fields we need, not authors, assets or tracking metadata.
export function normalizeRelease(raw) {
  if (!raw || raw.draft !== false || raw.prerelease !== false) return null
  const version = stableVersion(raw.tag_name)
  if (!version || typeof raw.published_at !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(raw.published_at) || !Number.isFinite(Date.parse(raw.published_at))) return null
  const body = typeof raw.body === 'string' ? raw.body : ''
  // Long notes stay available at the original release; never silently truncate.
  return {
    version, tag_name: raw.tag_name, published_at: new Date(raw.published_at).toISOString(),
    name: typeof raw.name === 'string' ? raw.name.trim().slice(0, 180) : '',
    body: body.length <= MAX_BODY ? body : '', draft: false, prerelease: false,
  }
}

export function mergePublished(archive, published) {
  const versions = new Set(archive.map(release => release.version))
  const remote = new Map()
  for (const raw of published) {
    const item = normalizeRelease(raw)
    if (!item || versions.has(item.version)) continue
    const old = remote.get(item.version)
    if (!old || old.published_at < item.published_at || (old.published_at === item.published_at && old.tag_name !== 'v' + item.version && item.tag_name === 'v' + item.version)) remote.set(item.version, item)
  }
  return [...archive, ...[...remote.values()].map(item => ({ ...item, imported: true }))].sort((a, b) => compareVersions(a.version, b.version))
}

const languageHeading = text => /^(?:русский|russian|ru|русский язык)$/i.test(text) ? 'ru' : /^(?:english|en|английский)$/i.test(text) ? 'en' : null
const sectionType = title => /^(?:added|new|new features|новое|новые функции)$/i.test(title) ? 'new' : /^(?:fixed|fixes|bug fixes|исправлено|исправления)$/i.test(title) ? 'fixed' : /^(?:improved|improvements|улучшено|улучшения)$/i.test(title) ? 'improved' : null
// Render only React text. Simple Markdown punctuation and link destinations
// are removed for readability; no HTML, inline images, scripts or external links.
function plainText(line) {
  return line.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1').replace(/__([^_]+)__/g, '$1')
    .replace(/`([^`]+)`/g, '$1').trim()
}
export function parseReleaseNotes(body) {
  const groups = { original: [], ru: [], en: [] }
  let locale = 'original', active = null, fenced = false
  const add = (kind, text) => {
    if (!text) return
    if (!active) { active = { title: '', type: null, items: [] }; groups[locale].push(active) }
    active.items.push({ kind, text })
  }
  for (const line of body.replace(/\r\n?/g, '\n').split('\n')) {
    const clean = line.trim()
    if (/^```|^~~~/.test(clean)) { fenced = !fenced; continue }
    if (fenced) { add('text', clean); continue }
    if (!clean || /^[-*_]{3,}$/.test(clean)) continue
    // GitHub compare footer is represented by our fixed official source link.
    if (/^\*\*Full changelog\b/i.test(clean)) continue
    const heading = /^(#{1,6})\s+(.+)$/.exec(clean)
    if (heading) {
      const title = plainText(heading[2].replace(/\s+#+$/, ''))
      const language = languageHeading(title)
      if (language) { locale = language; active = null; continue }
      if (heading[1].length === 1 && /^VKify\s+v?\d+\.\d+\.\d+$/i.test(title)) continue
      active = { title, type: sectionType(title), items: [] }; groups[locale].push(active)
      continue
    }
    const bullet = /^(?:[-*+]\s+|\d+\.\s+)(.+)$/.exec(clean)
    add(bullet ? 'bullet' : 'text', plainText(bullet ? bullet[1] : clean))
  }
  for (const key of Object.keys(groups)) groups[key] = groups[key].filter(section => section.title || section.items.length)
  return groups
}
export function localizePublished(release, lang) {
  const groups = parseReleaseNotes(release.body)
  const has = key => groups[key].some(section => section.items.length || section.title)
  const other = lang === 'ru' ? 'en' : 'ru'
  const noteLanguage = has(lang) ? lang : has(other) ? other : 'original'
  const sections = groups[noteLanguage]
  const items = sections.flatMap(section => section.items)
  const title = release.name || `VKify ${release.version}`
  return { ...release, title, sourceUrl: `${RELEASES_WEB}/tag/${encodeURIComponent(release.tag_name)}`,
    date: release.published_at, noteLanguage, sections,
    highlights: items.slice(0, 3).map(item => item.text),
    changes: Object.fromEntries(['new','fixed','improved'].map(type => [type, sections.filter(s => s.type === type).flatMap(s => s.items.map(item => item.text))])),
  }
}

// Bounded pagination, strict fixed endpoint, no token, referrer, credentials,
// redirect, asset downloads or requests based on user query / release content.
export async function fetchPublishedReleases({ fetcher = fetch, archivedVersions = [], timeoutMs = 8000 } = {}) {
  const controller = new AbortController()
  const deadline = setTimeout(() => controller.abort(), timeoutMs)
  const known = new Set(archivedVersions), seen = new Map()
  try {
    for (let page = 1; page <= MAX_PAGES; page++) {
      const response = await fetcher(`${RELEASES_API}?per_page=${PAGE_SIZE}&page=${page}`, {
        headers: { Accept: 'application/vnd.github+json' }, signal: controller.signal,
        credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
      })
      if (!response.ok) throw new Error('Public releases unavailable (' + response.status + ')')
      const rows = await response.json()
      if (!Array.isArray(rows) || rows.length > PAGE_SIZE) throw new Error('Invalid public release list')
      for (const raw of rows) {
        const item = normalizeRelease(raw)
        if (!item || known.has(item.version)) continue
        const old = seen.get(item.version)
        if (!old || old.published_at < item.published_at || (old.published_at === item.published_at && old.tag_name !== 'v' + item.version && item.tag_name === 'v' + item.version)) seen.set(item.version, item)
      }
      if (seen.size > MAX_RESULTS) throw new Error('Public release list exceeds supported limit')
      if (rows.length < PAGE_SIZE) return [...seen.values()].sort((a,b) => compareVersions(a.version,b.version))
    }
    throw new Error('Public release pagination exceeded the limit')
  } finally { clearTimeout(deadline) }
}

let memory = null, pending = null
function readCache() {
  try {
    const value = memory || JSON.parse(localStorage.getItem(CACHE_KEY))
    if (!value || !Number.isFinite(value.savedAt) || value.savedAt > Date.now() || Date.now() - value.savedAt > MAX_STALE || !Array.isArray(value.releases) || value.releases.length > MAX_RESULTS) return null
    return { savedAt: value.savedAt, releases: value.releases.map(normalizeRelease).filter(Boolean) }
  } catch { return null }
}
export function cachedPublishedReleases() { return readCache()?.releases || [] }
export async function loadPublishedReleases(archivedVersions, { force = false } = {}) {
  const cache = readCache()
  if (!force && cache && Date.now() - cache.savedAt <= CACHE_TTL) return cache.releases
  if (pending) return pending
  pending = fetchPublishedReleases({ archivedVersions }).then(releases => {
    memory = { savedAt: Date.now(), releases }
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(memory)) } catch { /* storage disabled */ }
    return releases
  }).finally(() => { pending = null })
  return pending
}

// Search the original author's text, and only classify explicit heading types.
export function filterPublished(release, activeFilter, needle) {
  const includes = value => String(value).toLocaleLowerCase().includes(needle)
  const matchesRelease = [release.version, release.title].some(includes)
  const sections = release.sections.filter(section => activeFilter === 'all' || section.type === activeFilter).map(section => ({ ...section,
    items: section.items.filter(item => !needle || matchesRelease || includes(section.title) || includes(item.text)),
  })).filter(section => section.items.length || ((!needle || matchesRelease || includes(section.title)) && section.title))
  if (activeFilter !== 'all' && !sections.length) return null
  if (needle && !matchesRelease && !sections.some(section => section.items.length || includes(section.title))) return null
  return { ...release, sections }
}
