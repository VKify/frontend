// Константы
const HEADER_HEIGHT = 80

/**
 * Фактическая высота навбара. Меряется вживую по элементу <nav> внутри
 * <header>, поэтому корректна и на мобиле (h-16 = 64px), и на десктопе
 * (h-20 = 80px). Баннер «Вышла версия…» — отдельный элемент НАД <nav> и
 * при любом скролле схлопывается, поэтому в офсет не попадает: секция
 * прилегает к навбару вплотную в обоих состояниях баннера.
 * Фолбэк (SSR / нет хедера) — HEADER_HEIGHT.
 */
function getHeaderOffset() {
  if (typeof document === 'undefined') return HEADER_HEIGHT
  const nav = document.querySelector('header nav')
  return nav ? Math.round(nav.getBoundingClientRect().height) : HEADER_HEIGHT
}

// The header is fixed; its version announcement never contributes to page
// layout. Scroll directly to the real nav height instead of first jumping 51px.
function smoothScrollToElement(element, offset) {
  if (!element) return
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const top = Math.max(0, element.getBoundingClientRect().top + window.scrollY - offset)
  window.scrollTo({ top, behavior: reduced ? 'instant' : 'smooth' })
}

/**
 * Плавный скролл к элементу по id с учётом отступа для фиксированного хедера.
 * @param {string} elementId - ID элемента для скролла
 * @param {number} offset - отступ сверху (по умолчанию высота хедера + 20px)
 */
export function scrollToElement(elementId, offset = getHeaderOffset()) {
  smoothScrollToElement(document.getElementById(elementId), offset)
}

/**
 * scroll-prop для react-router-hash-link.
 * Используется как: <HashLink scroll={scrollWithOffset} />
 * @param {HTMLElement} el - DOM элемент
 */
export function scrollWithOffset(el) {
  smoothScrollToElement(el, getHeaderOffset())
}

// Native smooth scrolling respects an interruption by the user. No timer
// forcibly returns the user to the top after the action is complete.
export function scrollToTop() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({top:0, behavior:reduced?'instant':'smooth'})
}

/**
 * Получить текущую активную секцию из списка
 * @param {string[]} sectionIds - массив ID секций
 * @param {number} offset - отступ для расчёта
 * @returns {string|null}
 */
export function getActiveSection(sectionIds, offset = 150) {
  const scrollPosition = window.scrollY + offset

  for (let i = sectionIds.length - 1; i >= 0; i--) {
    const element = document.getElementById(sectionIds[i])
    if (element && scrollPosition >= element.offsetTop) {
      return sectionIds[i]
    }
  }

  return null
}
