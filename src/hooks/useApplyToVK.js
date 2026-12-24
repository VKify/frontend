/**
 * useApplyToVK — общая логика детальных страниц темы/обоев:
 *   • определяет наличие расширения (через useExtension)
 *   • применяет настройки, если расширение есть, иначе показывает InstallModal
 *   • держит флаг «применено» с авто-сбросом и состояние модалки установки
 *
 *   const { detected, applied, apply, showInstallModal, closeInstallModal } = useApplyToVK()
 *   <button onClick={() => apply(config)}>{applied ? 'Применено!' : 'Применить'}</button>
 *   {showInstallModal && <InstallModal onClose={closeInstallModal} />}
 */
import { useState, useEffect, useRef, useCallback } from 'react'
import { useExtension } from './useExtension'

export function useApplyToVK(appliedMs = 3000) {
  const { detected, settings, saveSettings } = useExtension()
  const [applied, setApplied] = useState(false)
  const [applyError, setApplyError] = useState(false)
  const [applying, setApplying] = useState(false)
  const saving = useRef(false)
  const [showInstallModal, setShowInstallModal] = useState(false)
  const timerRef = useRef(null)

  useEffect(() => () => clearTimeout(timerRef.current), [])

  const apply = useCallback(async (settings) => {
    if (!settings || detected === null || saving.current) return
    if (detected) {
      saving.current = true
      setApplying(true)
      setApplied(false)
      setApplyError(false)
      clearTimeout(timerRef.current)
      let ok = false
      try { ok = await saveSettings(settings) }
      catch { /* bridge unavailable */ }
      finally { saving.current = false; setApplying(false) }
      if (ok) {
        setApplied(true)
        timerRef.current = setTimeout(() => setApplied(false), appliedMs)
      } else {
        setApplyError(true)
      }
    } else {
      setShowInstallModal(true)
    }
  }, [detected, saveSettings, appliedMs])

  const closeInstallModal = useCallback(() => setShowInstallModal(false), [])

  return { settings, detected, applied, applying, applyError, apply, showInstallModal, closeInstallModal }
}
