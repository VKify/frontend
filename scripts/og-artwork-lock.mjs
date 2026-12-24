import fs from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'

export const sha256 = value => createHash('sha256').update(value).digest('hex')
export const normalizedText = value => value.replace(/\r\n/g, '\n')
export const sourceHash = async file => sha256(normalizedText(await fs.readFile(file, 'utf8')))

// Rollup enumerates the exact local source modules of the live theme preview.
// Paths and line endings are normalized so Windows authoring and Linux CI agree.
// Third-party module code is pinned by package-lock instead of OS-specific bundles.
export async function previewSourceInputs(root, ids) {
  const local = [...new Set(ids.filter(id => path.isAbsolute(id)).map(id => path.relative(root, id.split('?')[0]).split(path.sep).join('/')).filter(id => id && !id.startsWith('..') && !id.startsWith('node_modules/')))].sort()
  if (!local.includes('scripts/og-theme-preview.jsx') || !local.includes('src/components/common/VkMockup.jsx')) throw new Error('Could not fingerprint the theme preview source graph')
  return Promise.all(local.map(async file => [file, await sourceHash(path.join(root, file))]))
}

export async function artworkLock(inputSha256, paths, resolveFile) {
  if (new Set(paths).size !== paths.length) throw new Error('Duplicate social artwork path')
  const files = {}
  for (const relative of [...paths].sort()) {
    try { files[relative] = sha256(await fs.readFile(resolveFile(relative))) }
    catch (error) { throw new Error('Missing or unreadable social artwork: ' + relative, { cause: error }) }
  }
  return { schema: 1, inputSha256, files }
}

export function verifyArtworkLock(approved, current) {
  if (approved?.schema !== 1 || approved.inputSha256 !== current.inputSha256) {
    throw new Error('Social artwork inputs changed. Run the full OG generator, review the artwork and commit its updated lock.')
  }
  for (const relative of new Set([...Object.keys(approved.files || {}), ...Object.keys(current.files)])) {
    if (approved.files?.[relative] !== current.files[relative]) {
      throw new Error('Social artwork missing, changed or stale: ' + relative + '. Review the full generated batch and commit its lock.')
    }
  }
}
