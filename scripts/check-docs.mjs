import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { openDocsReference, releaseVersionIssues } from './docs-reference.mjs'
import config from '../src/config/index.js'
import { AVATAR_SHAPES } from '../src/data/avatarShapes.js'
import contract from '../src/data/theme-contract.json' with { type: 'json' }
import { DOCS } from '../src/data/docs.js'
import dimensions from '../src/data/docsMediaDimensions.json' with { type: 'json' }
import { changelog } from '../src/data/changelog.js'

const root = fileURLToPath(new URL('../', import.meta.url))
const { values } = parseArgs({
  options: { ref: { type: 'string' }, 'require-reference': { type: 'boolean' } },
  strict: true,
})
const targets = new Set()
let screenshots = 0
const checkedImages = new Set()
function checkDimensions(slug, media) {
  const key = slug + '/' + media.file
  const png = readFileSync(resolve(root, 'public/docs', key))
  assert(png.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])), 'Unexpected docs image format: ' + key)
  assert.deepEqual(dimensions[key], [png.readUInt32BE(16), png.readUInt32BE(20)], 'Update reserved screenshot dimensions for ' + key)
  checkedImages.add(key)
}
for (const doc of DOCS) {
  assert(doc.features.length, `${doc.slug}: empty page`)
  const anchors = new Set()
  for (const feature of doc.features) {
    assert(!anchors.has(feature.anchor), `${doc.slug}: duplicate ${feature.anchor}`)
    anchors.add(feature.anchor)
    targets.add(`${doc.slug}#${feature.anchor}`)
    for (const lang of ['ru', 'en']) {
      const text = feature[lang]
      assert(text?.title && text?.lead && text?.access, `${doc.slug}/${feature.anchor}: missing ${lang} guide`)
      assert(text.how?.length || text.items?.length, `${doc.slug}/${feature.anchor}: missing ${lang} instructions`)
    }
    for (const media of feature.media) {
      assert(existsSync(resolve(root, 'public/docs', doc.slug, media.file)), `Missing screenshot ${doc.slug}/${media.file}`)
      checkDimensions(doc.slug, media)
      screenshots++
    }
  }
  if (doc.overviewMedia) checkDimensions(doc.slug, doc.overviewMedia)
}

assert.deepEqual(Object.keys(dimensions).sort(), [...checkedImages].sort(), 'Stale docs image dimensions')
console.log('Verified local RU/EN content: ' + DOCS.length + ' pages, ' + targets.size + ' articles and ' + screenshots + ' screenshot references.')

// A release check may pin a local tag/commit rather than a mutable sibling.
// Explicit directory/ref requests must never silently become local-only.
const extensionDir = resolve(process.env.VKIFY_EXTENSION_DIR || resolve(root, '../vkify-extension'))
const reference = openDocsReference(extensionDir, {
  ref: values.ref,
  required: Boolean(values['require-reference'] || values.ref || process.env.VKIFY_EXTENSION_DIR),
})
if (!reference) {
  console.warn('LOCAL ONLY: extension reference not found at ' + extensionDir + '. Cross-repository release gate was not run. Use --ref <public-release-tag> or --require-reference with VKIFY_EXTENSION_DIR.')
} else {
  console.log('Extension reference: ' + reference.description)
  const version = JSON.parse(reference.read('package.json')).version
  const manifestVersion = JSON.parse(reference.read('manifest/base.json')).version
  const captureVersion = JSON.parse(readFileSync(resolve(root, 'public/docs/capture.json'), 'utf8')).version
  console.log('Versions: site=' + config.app.version + ', package=' + version + ', manifest=' + manifestVersion + ', captures=' + captureVersion)
  const issues = releaseVersionIssues({ site: config.app.version, packageVersion: version, manifestVersion, captureVersion })
  if (issues.source.length) {
    throw new Error('Release reference mismatch:\n' + issues.source.join('\n'))
  }
  if (issues.captures.length) {
    console.error('STALE CAPTURES: ' + issues.captures.join(' '))
  }
  assert.equal(changelog[0]?.version, version, 'Latest changelog differs from checked release')
  const schema = reference.read('src/shared/constants/settings-schema.ts')
  const portable = [...schema.matchAll(/^  (\w+):[^\n]*?\bscopes: (?:THX|TH)\b[^\n]*/gm)]
  assert.deepEqual([...contract.keys].sort(), portable.map(match => match[1]).sort(), 'Portable theme keys differ from extension. Regenerate theme-contract.json from the release source.')
  const aliases = Object.fromEntries(portable.flatMap(match => {
    const short = match[0].match(/short: '([^']+)'/)
    return short ? [[match[1], short[1]]] : []
  }))
  assert.deepEqual(contract.aliases, aliases, 'Portable theme aliases differ from extension')
  for (const key of contract.keys) assert(key in contract.defaults, 'Missing portable theme default: ' + key)
  const shapeSource = reference.read('src/content/features/appearance/theme/border-radius.ts')
  const expectedShapes = Object.fromEntries([...shapeSource.matchAll(/^\s+(\w+):\s+'([^']+)'/gm)].map(match => [match[1], match[2]]))
  assert.deepEqual(AVATAR_SHAPES, expectedShapes, 'Theme preview avatar shapes differ from extension')
  const tabSource = reference.read('src/popup/constants/tabs.ts')
  const tabIds = [...tabSource.matchAll(/\{ id: '([^']+)'/g)].map(match => match[1])
  assert.deepEqual(DOCS.map(doc => doc.popupTab), tabIds, 'Documentation navigation differs from popup tabs')
  for (const page of ['profile', 'feed', 'messenger']) {
    const name = page[0].toUpperCase() + page.slice(1)
    const ui = reference.read('src/popup/components/tabs/hiding/' + page + '/' + name + 'Page.tsx')
    const ids = [...ui.matchAll(/id: '([^']+)'/g)].map(match => match[1]).sort()
    const guide = DOCS.find(doc => doc.slug === 'hiding').features.find(feature => feature.anchor === page)
    assert.deepEqual(guide.subfeatures.map(item => item.id).sort(), ids, page + ': documented controls differ from popup')
  }
  const source = reference.read('src/shared/constants/docs.ts')
  for (const match of source.matchAll(/\['([^']+)',\s*'([^']+)'\]/g)) {
    assert(targets.has(`${match[1]}#${match[2]}`), `Broken extension documentation link: ${match[1]}#${match[2]}`)
  }
  console.log('Verified reference structure: portable defaults, avatar shapes, popup tabs, hiding controls and documentation links.')
  if (issues.captures.length) {
    process.exitCode = 1
    console.error('RELEASE GATE FAILED: screenshots must be regenerated for ' + version + '.')
  } else {
    console.log('RELEASE GATE PASSED for ' + version + '.')
  }
}
