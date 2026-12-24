import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { randomUUID } from 'node:crypto'
import { openDocsReference, releaseVersionIssues } from './docs-reference.mjs'

const released = { site: '2.3.1', packageVersion: '2.3.1', manifestVersion: '2.3.1', captureVersion: '2.3.1' }

test('matching declared public source and screenshots passes', () => {
  assert.deepEqual(releaseVersionIssues(released), { source: [], captures: [] })
})
test('unreleased sibling checkout cannot masquerade as public release', () => {
  const result = releaseVersionIssues({ ...released, packageVersion: '2.4.0', manifestVersion: '2.4.0' })
  assert.equal(result.source.length, 1)
  assert.match(result.source[0], /2.3.1.*2.4.0/)
  assert.equal(result.captures.length, 1)
})
test('correct source reference still rejects stale screenshot capture', () => {
  const result = releaseVersionIssues({ ...released, captureVersion: '2.3.0' })
  assert.deepEqual(result.source, [])
  assert.equal(result.captures.length, 1)
  assert.match(result.captures[0], /2.3.0.*2.3.1/)
})
test('manifest mismatch blocks release independently', () => {
  const result = releaseVersionIssues({ ...released, manifestVersion: '2.4.0' })
  assert.equal(result.source.length, 1)
  assert.match(result.source[0], /manifest.*2.4.0.*2.3.1/)
  assert.deepEqual(result.captures, [])
})
test('missing metadata is not accepted as a matching release', () => {
  const result = releaseVersionIssues({})
  assert.ok(result.source.length >= 2)
  assert.equal(result.captures.length, 1)
})
const missing = resolve(tmpdir(), 'vkify-docs-missing-' + randomUUID())
test('missing inferred reference clearly resolves to local-only', () => {
  assert.equal(openDocsReference(missing), null)
})
test('missing explicit source path fails instead of silently skipping', () => {
  assert.throws(() => openDocsReference(missing, { required: true }), /mapping not found/)
})
test('explicit Git ref requires an existing repository', () => {
  assert.throws(() => openDocsReference(missing, { ref: 'v2.3.1' }), /repository not found/)
})
