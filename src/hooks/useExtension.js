/**
 * useExtension — React-хук для общения с расширением VKify через postMessage.
 *
 * Протокол (реализован в site-bridge.ts):
 *   Сайт → расширение:  VKIFY_GET_SETTINGS    {}
 *   Сайт → расширение:  VKIFY_SAVE_SETTINGS   { settings, requestId }
 *   Расширение → сайт:  VKIFY_EXTENSION_READY { version, settings }
 *   Расширение → сайт:  VKIFY_SETTINGS_SAVED  { settings, requestId }
 *   Расширение → сайт:  VKIFY_SETTINGS_ERROR  { requestId }
 *
 * saveSettings(partial) возвращает Promise<boolean> после подтверждения,
 * ошибки или таймаута; checkConnection повторяет проверку по тому же мосту.
 */
import { useState, useEffect, useCallback, useRef } from 'react'

const DETECT_TIMEOUT_MS = 2000
const SAVE_TIMEOUT_MS = 15000

export function useExtension({ verifyLegacyAcknowledgements = false } = {}) {
  const [detected, setDetected] = useState(null) // null = проверяем, false = нет, true = есть
  const [version, setVersion] = useState(null)
  const [settings, setSettings] = useState({})
  const timerRef = useRef(null)
  const pendingRef = useRef(new Map())
  const issuedRef = useRef(new Set())
  const legacyTimeoutRef = useRef(false)

  const checkConnection = useCallback(() => {
    clearTimeout(timerRef.current)
    setDetected(null)
    timerRef.current = setTimeout(() => setDetected(false), DETECT_TIMEOUT_MS)
    window.postMessage({ type: 'VKIFY_GET_SETTINGS' }, window.location.origin)
  }, [])

  useEffect(() => {
    function onMessage(event) {
      if (event.source !== window || event.origin !== window.location.origin) return
      const { type, version: ver, settings: s, requestId } = event.data ?? {}
      if (typeof type !== 'string' || !type.startsWith('VKIFY_')) return

      if (type === 'VKIFY_EXTENSION_READY') {
        clearTimeout(timerRef.current)
        setDetected(true)
        if (ver) setVersion(ver)
        if (s) setSettings(prev => ({ ...prev, ...s }))
      }

      if (type !== 'VKIFY_SETTINGS_SAVED' && type !== 'VKIFY_SETTINGS_ERROR') return

      // IDs are supported by the released v2.3.1 bridge. Keep the legacy
      // fallback, but do not let an expired/duplicate own ACK overwrite state.
      const id = requestId ?? pendingRef.current.keys().next().value
      const pending = pendingRef.current.get(id)
      if (requestId != null && !pending && (verifyLegacyAcknowledgements || issuedRef.current.has(requestId))) return

      // Welcome's primitive writes must be confirmed value-for-value even
      // with a request ID. The bridge can accept only a subset of a patch
      // (e.g. unknown keys on an older version); a correlated partial ACK
      // is not a successful save of the complete action.
      const confirmsPatch = pending && s && Object.entries(pending.partial).every(([key, value]) => Object.is(s[key], value))
      if (verifyLegacyAcknowledgements && requestId != null && pending && type === 'VKIFY_SETTINGS_SAVED' && !confirmsPatch) {
        const confirmed = Object.fromEntries(Object.entries(pending.partial).filter(([key, value]) => s && Object.is(s[key], value)))
        if (Object.keys(confirmed).length) setSettings(prev => ({ ...prev, ...confirmed }))
        clearTimeout(pending.timer)
        pendingRef.current.delete(id)
        pending.resolve(false)
        return
      }
      if (requestId == null && verifyLegacyAcknowledgements) {
        // Welcome writes only primitive settings. An old bridge without IDs
        // must echo the requested values before we can report success. An
        // uncorrelated error after a timeout could belong to an older write.
        if (!pending) return
        if (type === 'VKIFY_SETTINGS_SAVED' && !confirmsPatch) return
        if (type === 'VKIFY_SETTINGS_ERROR' && legacyTimeoutRef.current) return
      }

      if (type === 'VKIFY_SETTINGS_SAVED' && s) {
        setSettings(prev => ({ ...prev, ...s }))
      }
      if (pending) {
        clearTimeout(pending.timer)
        pendingRef.current.delete(id)
        pending.resolve(type === 'VKIFY_SETTINGS_SAVED')
      }
    }

    window.addEventListener('message', onMessage)
    checkConnection()

    return () => {
      window.removeEventListener('message', onMessage)
      clearTimeout(timerRef.current)
      for (const pending of pendingRef.current.values()) {
        clearTimeout(pending.timer)
        pending.resolve(false)
      }
      pendingRef.current.clear()
      issuedRef.current.clear()
      legacyTimeoutRef.current = false
    }
  }, [checkConnection, verifyLegacyAcknowledgements])

  const saveSettings = useCallback((partial) => {
    return new Promise(resolve => {
      const requestId = crypto.randomUUID()
      const timer = setTimeout(() => {
        pendingRef.current.delete(requestId)
        legacyTimeoutRef.current = true
        resolve(false)
      }, SAVE_TIMEOUT_MS)
      issuedRef.current.add(requestId)
      pendingRef.current.set(requestId, { resolve, timer, partial })
      try {
        window.postMessage({ type: 'VKIFY_SAVE_SETTINGS', settings: partial, requestId }, window.location.origin)
      } catch {
        clearTimeout(timer)
        pendingRef.current.delete(requestId)
        resolve(false)
      }
    })
  }, [])

  return { detected, version, settings, saveSettings, checkConnection }
}
