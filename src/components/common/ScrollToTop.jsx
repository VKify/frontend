import { useEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import { isCatalog } from '../../hooks/useCatalogLocation'

export default function ScrollToTop() {
  const { pathname, hash } = useLocation()
  const navigationType = useNavigationType()
  const prevPathname = useRef(pathname)

  useEffect(() => {
    // Documentation restores light-weight routes and anchors before paint.
    if (/^\/docs(?:\/|$)/.test(pathname)) { prevPathname.current = pathname; return }
    // Не скроллим если есть hash - HashLink обработает сам
    if (hash) return

    // Скроллим только при реальной смене страницы
    if (prevPathname.current !== pathname) {
      if (navigationType !== 'POP' || !isCatalog(pathname)) window.scrollTo({ top: 0, behavior: 'instant' })
      prevPathname.current = pathname
    }
  }, [pathname, hash, navigationType])

  return null
}
