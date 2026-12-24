import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const DOC_MAPPING = 'src/shared/constants/docs.ts'

/** A source reference is either an explicit immutable local Git object or
 * an unpacked/working checkout. Neither path changes the extension tree. */
export function openDocsReference(directory, { ref, required = false } = {}) {
  const root = resolve(directory)
  if (ref) {
    if (!existsSync(root)) throw new Error('Extension repository not found: ' + root)
    const git = args => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 })
    let commit
    try {
      commit = git(['rev-parse', '--verify', '--end-of-options', ref + '^{commit}']).trim()
    } catch {
      throw new Error('Extension Git reference not found: ' + ref + ' in ' + root)
    }
    if (!/^[0-9a-f]{40,64}$/.test(commit)) throw new Error('Cannot resolve immutable Git commit: ' + ref)
    const read = relative => git(['show', commit + ':' + relative])
    // A Git ref is always required, even if the default directory was inferred.
    try { read(DOC_MAPPING) } catch {
      throw new Error('Documentation mapping missing in extension reference ' + ref + ' (' + commit + ')')
    }
    return { description: root + ' @ ' + ref + ' (' + commit + ')', read }
  }

  if (!existsSync(resolve(root, DOC_MAPPING))) {
    if (required) throw new Error('Extension documentation mapping not found in ' + root)
    return null
  }
  return { description: root + ' (working tree / exported source)', read: relative => readFileSync(resolve(root, relative), 'utf8') }
}

/** Separate a wrong source reference from stale captures of the right release.
 * This allows useful structural checks on the correct source without letting a
 * stale capture pass. Screenshots are never relabelled by this check. */
export function releaseVersionIssues({ site, packageVersion, manifestVersion, captureVersion }) {
  const source = []
  const captures = []
  if (typeof site !== 'string' || !site) source.push('Site version is missing.')
  if (typeof packageVersion !== 'string' || !packageVersion) source.push('Extension package version is missing.')
  if (!manifestVersion || manifestVersion !== packageVersion) {
    source.push('Extension manifest version ' + (manifestVersion || '(missing)') + ' differs from package ' + (packageVersion || '(missing)') + '.')
  }
  if (site !== packageVersion) {
    source.push('Site declares ' + (site || '(missing)') + ', but the selected extension source is ' + (packageVersion || '(missing)') + '. Select the confirmed public release with --ref or VKIFY_EXTENSION_DIR; do not relabel an unreleased checkout.')
  }
  if (!captureVersion || captureVersion !== packageVersion) {
    captures.push('Documentation capture is ' + (captureVersion || '(missing)') + ', but the selected extension source is ' + (packageVersion || '(missing)') + '. Regenerate screenshots from that exact release (docs/documentation-maintenance.md).')
  }
  return { source, captures }
}
