import { useState, useEffect, useCallback } from 'react'
import { cachedPublishedReleases, loadPublishedReleases } from '../services/publishedReleases'
import { changelog } from '../data/changelog'

const archivedVersions = changelog.map(r => r.version)

// Only the changelog route asks GitHub. Prerender and first paint stay on the
// exact local history; afterwards a bounded request can reveal new releases.
export function usePublishedReleases(enabled = true) {
  const [releases, setReleases] = useState([])
  const [status, setStatus] = useState('idle')
  const [attempt, setAttempt] = useState(0)
  const retry = useCallback(() => setAttempt(n => n + 1), [])
  useEffect(() => {
    if (!enabled || window.__PRERENDER_INJECTED?.isPrerender) return
    let live = true
    const cached = cachedPublishedReleases()
    if (cached.length) setReleases(cached)
    setStatus('loading')
    const timer = setTimeout(() => {
      loadPublishedReleases(archivedVersions, { force: attempt > 0 }).then(items => {
        if (live) { setReleases(items); setStatus('ready') }
      }, () => { if (live) setStatus('unavailable') })
    }, 250)
    return () => { live = false; clearTimeout(timer) }
  }, [enabled, attempt])
  return { releases, status, retry }
}
