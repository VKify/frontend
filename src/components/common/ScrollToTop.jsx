import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import { isCatalog } from '../../hooks/useCatalogLocation'
import { isNewsList } from '../../hooks/useNewsLocation'

// Same-visit history only. Documentation and the theme catalog own their
// specialized anchor/filter restoration. No persistent user tracking.
const positions = new Map()
const remember = (key, top) => {
  positions.set(key, top)
  if (positions.size > 80) positions.delete(positions.keys().next().value)
}
export default function ScrollToTop() {
  const { pathname, hash, key } = useLocation()
  const navigationType = useNavigationType()
  const previous = useRef({pathname, key})
  useLayoutEffect(() => {
    const changedPath = previous.current.pathname !== pathname
    const changedEntry = previous.current.key !== key
    previous.current = {pathname, key}
    if (/^\/docs(?:\/|$)/.test(pathname) || isCatalog(pathname) || isNewsList(pathname)) {
      if (isCatalog(pathname) && changedPath && navigationType !== 'POP' && !hash) window.scrollTo({top:0, behavior:'instant'})
      return
    }
    const saved = navigationType === 'POP' && changedEntry ? positions.get(key) : undefined
    if (!hash) {
      if (saved !== undefined) window.scrollTo({top:saved, behavior:'instant'})
      else if (changedPath) window.scrollTo({top:0, behavior:'instant'})
    }
    // Record the old entry while it is actually on screen. Cleanup does not
    // use a clamped position from the newly mounted short page.
    let last = window.scrollY
    const record = () => { last = window.scrollY; remember(key,last) }
    record()
    window.addEventListener('scroll', record, {passive:true})
    return () => {window.removeEventListener('scroll',record);remember(key,last)}
  }, [pathname, hash, key, navigationType])
  return null
}
