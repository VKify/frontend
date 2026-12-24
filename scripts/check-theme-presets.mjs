#!/usr/bin/env node
/** Check the website's portable preset catalogue against the exact released extension. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { openDocsReference } from './docs-reference.mjs'
import { themes, themeCategories } from '../src/data/themes.js'
import config from '../src/config/index.js'
import { ru } from '../src/i18n/locales/ru.js'
import { en } from '../src/i18n/locales/en.js'

const root=fileURLToPath(new URL('../',import.meta.url))
const {values}=parseArgs({options:{ref:{type:'string'}},strict:true})
const ref=values.ref||'v'+config.app.version
const reference=openDocsReference(process.env.VKIFY_EXTENSION_DIR||resolve(root,'../vkify-extension'),{ref,required:true})
assert.equal(JSON.parse(reference.read('package.json')).version,config.app.version,'Select the published site version, not a future checkout.')
assert.equal(JSON.parse(reference.read('manifest/base.json')).version,config.app.version)
const source=reference.read('src/shared/theme-presets.ts')
const canonical=[...source.matchAll(/\{ id: '([^']+)', name: '([^']+)', color: '([^']*)', accent: '([^']*)', category: '([^']+)' \}/g)]
  .map(([,id,name,bg,accent,category])=>({id,name,bg,accent,category}))
assert.equal(canonical.length,(source.match(/^\s*\{ id:/gm)||[]).length,'Theme preset format changed; inspect it instead of silently missing records.')
assert.equal(canonical.filter(p=>p.id==='default'&&p.bg===''&&p.accent==='').length,1,'The extension default must remain a native reset, not a colored website preset.')
const published=canonical.filter(p=>p.id!=='default')
const actual=themes.map(p=>({id:p.id,name:p.name,bg:p.config.custom_theme,accent:p.config.custom_accent,category:p.category}))
assert.deepEqual(actual,published,'Theme IDs/order/name/RGB/category differ from the selected public release.')
assert.equal(config.stats.themes,String(published.length),'Site theme counter is not synchronized.')
const categories=reference.read('src/popup/constants/appearance.ts').match(/export const THEME_CATEGORIES:[\s\S]+?Object\.freeze\(\[([\s\S]*?)\]\);/)?.[1]
assert.ok(categories,'Extension categories changed; review the new source format.')
assert.deepEqual(themeCategories.map(p=>p.id),[...categories.matchAll(/id: '([^']+)'/g)].map(([,id])=>id))
for(const theme of themes){
  assert.equal(theme.config.custom_theme_id,theme.id)
  assert.equal(theme.config.block_opacity,1,'Preserve the site preset preview/apply override.')
  assert.deepEqual([theme.preview.bg,theme.preview.accent],[theme.config.custom_theme,theme.config.custom_accent])
  for(const tag of theme.tags){
    assert.ok(Object.hasOwn(ru.themeTags,tag)&&Object.hasOwn(en.themeTags,tag),'Missing localized tag: '+tag)
  }
  const image=readFileSync(resolve(root,'public/og/themes',theme.id+'.png'))
  assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],[1200,630],'Missing/incorrect OG dimensions: '+theme.id)
}
console.log(reference.description)
console.log('PASS '+published.length+' published color presets, 1 native default excluded; IDs, order, names, RGB, categories, localized tags, overrides and OG images are synchronized.')
