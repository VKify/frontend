import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'

export default function FloatingMenu({ open, onClose, anchorRef, children, dropUp = false, block = false, align = 'right', id, label, narrow = false }) {
  const reduced = useReducedMotion()
  const menuRef = useRef(null)
  const [coords, setCoords] = useState(null)
  const focusedOpen = useRef(false)
  const portalTarget = anchorRef.current?.closest('dialog[open]') || document.body
  const position = useCallback(() => {
    const anchor = anchorRef.current
    if (!anchor) return
    const rect = anchor.getBoundingClientRect()
    const width = Math.min(block ? rect.width : narrow ? 190 : 288, window.innerWidth - 16)
    const height = menuRef.current?.scrollHeight || 320
    const above = dropUp || (rect.bottom + height + 8 > innerHeight && rect.top > innerHeight - rect.bottom)
    setCoords({
      left: Math.max(8, Math.min(align === 'left' ? rect.left : rect.right - width, innerWidth - width - 8)),
      width,
      ...(above ? { bottom: innerHeight - rect.top + 8 } : { top: rect.bottom + 8 }),
      maxHeight: Math.max(80, above ? rect.top - 16 : innerHeight - rect.bottom - 16),
    })
  }, [anchorRef, block, dropUp, align, narrow])

  useLayoutEffect(() => {
    if (!open) { focusedOpen.current = false; setCoords(null); return }
    if (!coords || !menuRef.current || focusedOpen.current) return
    focusedOpen.current = true
    menuRef.current.querySelector('[role^=menuitem]')?.focus({preventScroll:true})
  }, [open, coords])

  useEffect(() => {
    if (!open) return
    position()
    const outside = event => {
      if (!anchorRef.current?.contains(event.target) && !menuRef.current?.contains(event.target)) onClose()
    }
    const keyboard = event => {
      const inMenu = anchorRef.current?.contains(document.activeElement) || menuRef.current?.contains(document.activeElement)
      if (event.key === 'Escape' && inMenu) {
        event.preventDefault()
        event.stopPropagation()
        onClose()
        const trigger = anchorRef.current?.querySelector('button[aria-haspopup="menu"]') || anchorRef.current?.querySelector('button')
        trigger?.focus({preventScroll:true})
      }
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
      if (!inMenu) return
      event.preventDefault()
      const items = [...(menuRef.current?.querySelectorAll('[role^=menuitem]') || [])]
      if (!items.length) return
      const current = items.indexOf(document.activeElement)
      let index = current
      switch (event.key) {
        case 'Home': index = 0; break
        case 'End': index = items.length - 1; break
        case 'ArrowDown': index = (current + 1) % items.length; break
        case 'ArrowUp': index = current <= 0 ? items.length - 1 : current - 1; break
      }
      items[index]?.focus()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', keyboard)
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position, true)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', keyboard)
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position, true)
    }
  }, [open, onClose, anchorRef, position])

  return createPortal(
    <AnimatePresence>
      {open && coords && (
        <motion.div ref={menuRef} id={id} role="menu" aria-label={label}
          initial={reduced ? false : { opacity: 0, y: dropUp ? -8 : 8, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduced ? { opacity: 1 } : { opacity: 0, y: dropUp ? -8 : 8, scale: 0.97 }}
          transition={{ duration: reduced ? 0 : 0.15 }}
          style={{ position: 'fixed', ...coords, zIndex: 60 }}
          className="overflow-y-auto rounded-2xl border border-gray-200 bg-white p-2 shadow-2xl dark:border-gray-800 dark:bg-gray-900">
          {children}
        </motion.div>
      )}
    </AnimatePresence>,
    portalTarget,
  )
}
