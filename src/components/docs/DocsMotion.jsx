import { createContext, useContext, useLayoutEffect, useMemo, useRef } from 'react'
import { useLocation } from 'react-router-dom'

const MotionContext = createContext(false)
export function DocsMotionProvider({ children }) {
  const { pathname } = useLocation()
  const mounted = useRef(false)
  const animate = useMemo(() => mounted.current && !window.__PRERENDER_INJECTED?.isPrerender, [pathname])
  useLayoutEffect(() => { mounted.current = true }, [])
  return <MotionContext.Provider value={animate}>{children}</MotionContext.Provider>
}
export function DocsContent({ children, className = '' }) {
  const { pathname } = useLocation()
  const animate = useContext(MotionContext)
  return <div key={pathname} data-docs-content className={className + (animate ? ' docs-content-enter' : '')}>{children}</div>
}
