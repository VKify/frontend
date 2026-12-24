// Derive the exact three home cards from the authoritative release news at
// build time. Article bodies, CTA and full-text search stay in the news routes.
export function homeNewsPreview(posts) {
  return posts.slice(0, 3).map(({ slug, date, image, translations }) => ({
    slug, date, image,
    translations: Object.fromEntries(Object.entries(translations).map(([lang, entry]) => [lang, { title: entry.title }]))
  }))
}
export const HOME_THEME_IDS = ['rose-pine', 'nord', 'dracula']
export const WELCOME_THEME_IDS = ['mocha', 'nord', 'dracula', 'tokyo-night', 'gruvbox', 'github-dark']

// Both entry pages use a fixed, already approved subset. The full public
// catalogue is only needed by the actual catalogue/detail routes.
export function themePreviewSubset(catalogue, ids, includeConfig = false) {
  return ids.map(id => {
    const theme = catalogue.find(item => item.id === id)
    if (!theme) throw new Error('Public palette not found: ' + id)
    const { name, preview } = theme
    const result = { id, name, preview }
    if (includeConfig) {
      const { custom_theme_id, custom_theme, custom_accent } = theme.config
      result.config = { custom_theme_id, custom_theme, custom_accent }
    }
    return result
  })
}