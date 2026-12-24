import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { artworkLock, verifyArtworkLock, normalizedText, sha256 } from './og-artwork-lock.mjs'

test('source fingerprints ignore checkout line-ending differences, not content changes', () => {
  assert.equal(sha256(normalizedText('a\r\nb')), sha256(normalizedText('a\nb')))
  assert.notEqual(sha256(normalizedText('a\nc')), sha256(normalizedText('a\nb')))
})
test('actual file hashes reject missing, replaced and stale artwork', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'vkify-og-lock-'))
  const resolveFile = rel => path.join(dir, rel)
  await fs.writeFile(resolveFile('a.png'), 'approved')
  const approved = await artworkLock('source-v1', ['a.png'], resolveFile)
  verifyArtworkLock(approved, approved)
  assert.throws(() => verifyArtworkLock(approved, { ...approved, inputSha256: 'source-v2' }), /inputs changed/)
  await fs.writeFile(resolveFile('a.png'), 'replaced')
  assert.throws(() => verifyArtworkLock(approved, { ...approved, files: { 'a.png': sha256('replaced') } }), /changed or stale/)
  const actual = await artworkLock('source-v1', ['a.png'], resolveFile)
  assert.throws(() => verifyArtworkLock(approved, actual), /changed or stale/)
  await assert.rejects(artworkLock('source-v1', ['missing.png'], resolveFile), /Missing or unreadable/)
  assert.throws(() => verifyArtworkLock(approved, { ...approved, files: {} }), /missing, changed or stale/)
  // No recursive cleanup: remove only the exact fixture and empty directory.
  await fs.unlink(resolveFile('a.png'))
  await fs.rmdir(dir)
})
test('lock cannot silently omit newly referenced or duplicate assets', async () => {
  const approved = {schema:1,inputSha256:'same',files:{'old.png':'hash'}}
  assert.throws(() => verifyArtworkLock(approved,{...approved,files:{...approved.files,'new.png':'hash'}}), /missing, changed or stale/)
  await assert.rejects(artworkLock('same',['duplicate.png','duplicate.png'],x=>x), /Duplicate/)
})
