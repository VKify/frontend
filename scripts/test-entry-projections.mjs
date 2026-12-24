import { test } from 'node:test'
import assert from 'node:assert/strict'
import { news } from '../src/data/news.js'
import { themes } from '../src/data/themes.js'
import { homeNewsPreview, themePreviewSubset, HOME_THEME_IDS, WELCOME_THEME_IDS } from './home-news-preview.mjs'

test('home latest news preserves exact first three positions, images and localized titles without article text',()=>{
 const result=homeNewsPreview(news)
 assert.equal(result.length,3)
 for(const [i,p] of result.entries()){
  const source=news[i];assert.deepEqual([p.slug,p.date,p.image],[source.slug,source.date,source.image]);assert.deepEqual(Object.keys(p).sort(),['date','image','slug','translations'])
  for(const lang of ['ru','en'])assert.deepEqual(p.translations[lang],{title:source.translations[lang].title})
 }
 assert(JSON.stringify(result).length<JSON.stringify(news).length/10)
})
test('interactive home sample is exact three slots and omits the rest of the catalogue',()=>{
 assert.deepEqual(HOME_THEME_IDS,['rose-pine','nord','dracula'])
 const result=themePreviewSubset(themes,HOME_THEME_IDS)
 assert.deepEqual(result,HOME_THEME_IDS.map(id=>{const {name,preview}=themes.find(t=>t.id===id);return {id,name,preview}}))
})
test('Welcome preserves six real presets and exactly the three existing bridge write keys',()=>{
 assert.deepEqual(WELCOME_THEME_IDS,['mocha','nord','dracula','tokyo-night','gruvbox','github-dark'])
 const result=themePreviewSubset(themes,WELCOME_THEME_IDS,true)
 for(const p of result){const source=themes.find(t=>t.id===p.id);assert.equal(p.name,source.name);assert.deepEqual(p.preview,source.preview);assert.deepEqual(Object.keys(p.config).sort(),['custom_accent','custom_theme','custom_theme_id']);for(const key of Object.keys(p.config))assert.equal(p.config[key],source.config[key])}
 assert.throws(()=>themePreviewSubset(themes,['missing']))
})