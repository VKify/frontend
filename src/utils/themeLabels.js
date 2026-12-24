// Preserve portable/legacy tag IDs while localizing only display labels.
export function themeTagLabel(t, tag) {
  const labels = t('themeTags')
  return typeof tag === 'string' && Object.hasOwn(labels, tag) ? labels[tag] : tag
}

export function themeDescription(theme, lang) {
  return lang === 'en' ? (theme.descriptionEn || theme.description) : theme.description
}
