// Stable, locale-independent anchors for the existing legal sections. Never
// use translated headings as IDs; bookmarked links survive a language change.
export const legalSectionIds = {
  privacy: ['privacy-scope','privacy-data','privacy-purposes','privacy-transfers','privacy-recipients','privacy-storage','privacy-controls','privacy-website-support','privacy-contact'],
  terms: ['terms-service','terms-rules','terms-liability','terms-changes','terms-contact'],
}

// Layout only: retain every original sentence and its order. A long indivisible
// sentence is kept intact. Older browsers without Segmenter still read the
// full original paragraph; no text is silently dropped or summarized.
export function legalParagraphs(content, lang) {
  if (!content) return []
  if (!Intl.Segmenter) return [content]
  const segments = [...new Intl.Segmenter(lang, { granularity: 'sentence' }).segment(content)].map(part => part.segment)
  const result = []
  let current = ''
  for (const sentence of segments) {
    if (current && current.length + sentence.length > 365) { result.push(current.trim()); current = '' }
    current += sentence
  }
  if (current.trim()) result.push(current.trim())
  return result
}

// Turn only the existing, explicitly named contact addresses into links;
// preserve their displayed text, punctuation, and destinations.
const contactPattern = /(https:\/\/t\.me\/VKify|https:\/\/vk\.ru\/vkify|@vkify\b|vk\.com\/vkify|github\.com\/VKify\/)/gi
const destinations = {
  'https://t.me/vkify': 'https://t.me/VKify',
  'https://vk.ru/vkify': 'https://vk.ru/vkify',
  '@vkify': 'https://t.me/vkify',
  'vk.com/vkify': 'https://vk.com/vkify',
  'github.com/vkify/': 'https://github.com/VKify/',
}
export function legalTextParts(content) {
  return content.split(contactPattern).filter(Boolean).map(text => ({text, href:destinations[text.toLowerCase()] || null}))
}
