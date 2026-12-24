// Search only the locally published news. Preserve the editorial data and
// match the active language, without storing or transmitting the query.
const clean = value => String(value || '').replace(/\*\*/g, '').replace(/\s+/gu, ' ').trim()
const normalize = value => clean(value).normalize('NFKC').toLowerCase().replace(/ё/gu, 'е').replace(/[-‐‑‒–—−]/gu, ' ')
const tokenize = query => [...new Set(normalize(query).match(/[\p{L}\p{N}]+(?:\.[\p{L}\p{N}]+)*/gu) || [])]
const matching = (text, terms) => terms.filter(term => text.includes(term)).length
const sectionsOf = blocks => blocks.flatMap(block => block.type === 'ul' ? block.items : [block.text]).filter(Boolean).map(clean)

// Return a verbatim piece of the actual block rather than generating a summary.
// Begin near the matching text so it remains visible on small result cards.
function snippetOf(sections, required, terms) {
  const candidates = sections.map((text, order) => {
    const normalized = normalize(text)
    return { text, order, normalized, score: matching(normalized, required)*20 + matching(normalized, terms)*2 + (text.length > 35 ? 1 : 0) }
  }).filter(section => matching(section.normalized, required)>0).sort((a,b)=>b.score-a.score || a.order-b.order)
  const best = candidates[0]
  if (!best) return null
  const first = Math.min(...required.map(term => best.normalized.indexOf(term)).filter(position => position >= 0))
  const text = best.text
  let start = Math.max(0, first - 18)
  if (start > 0) {
    const boundary = text.lastIndexOf(' ', start)
    if (boundary >= 0 && start-boundary<18) start=boundary+1
  }
  let end = Math.min(text.length, start+175)
  if (end < text.length) {
    const boundary = text.lastIndexOf(' ', end)
    if (boundary > first+30) end=boundary
  }
  return (start > 0 ? '…' : '')+text.slice(start,end).trim()+(end < text.length ? '…' : '')
}

export function searchNews(posts, query, lang) {
  if (!query.trim()) return posts.map(post => ({ post, snippet: null }))
  const terms = tokenize(query)
  if (!terms.length) return []
  const phrase = terms.join(' ')
  const hits = []
  posts.forEach((post, order) => {
    const tr = post.translations[lang] || post.translations.ru
    const title = normalize(tr.title), excerpt = normalize(tr.excerpt), sections = sectionsOf(tr.blocks)
    const summary = title+' '+excerpt
    const allText = summary+' '+sections.map(normalize).join(' ')
    if (!terms.every(term => allText.includes(term))) return
    const titleHits = matching(title, terms)
    const summaryHits = matching(summary, terms)
    // Strong title hits beat excerpt hits, which beat body-only hits. Within
    // equally relevant titles preserve publication order (not repeated words).
    const score = titleHits === terms.length ? (title.includes(phrase) ? 320 : 300)
      : summaryHits === terms.length ? 200 + titleHits*5 + (excerpt.includes(phrase) ? 2 : 0)
      : 100 + summaryHits*5 + titleHits
    const required = terms.filter(term => !summary.includes(term))
    const snippet = required.length ? snippetOf(sections, required, terms) : null
    hits.push({ post, snippet, order, score })
  })
  hits.sort((a,b)=>b.score-a.score || a.order-b.order)
  return hits.map(({post,snippet})=>({post,snippet}))
}
