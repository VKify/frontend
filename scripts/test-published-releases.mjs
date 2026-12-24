import { test } from 'node:test'
import assert from 'node:assert/strict'
import { changelog } from '../src/data/changelog.js'
import { RELEASES_API, RELEASES_WEB, stableVersion, normalizeRelease, mergePublished, parseReleaseNotes, localizePublished, filterPublished, fetchPublishedReleases } from '../src/services/publishedReleases.js'
const release = (tag_name, extra={}) => ({ tag_name, name: tag_name, published_at:'2027-01-03T11:22:33Z', created_at:'2026-01-01T00:00:00Z', draft:false, prerelease:false, body:'# VKify 2.5.0\n\n## Русский\n\nНовые изменения.\n\n### Сообщения\n- Исходный русский текст\n\n### Исправлено\n- Восстановили функцию\n\n## English\n\nOriginal introduction.\n\n### Messages\n- Original English text\n\n### Fixed\n- Restored feature\n\n**Full changelog / Полный список:** [compare](https://github.com/VKify/vkify-extension/compare/v2.4.0...v2.5.0)', ...extra })
const archived = changelog.map(r=>r.version)

test('only strict stable semver and truly published metadata are accepted',()=>{
  assert.equal(stableVersion('v2.10.0'),'2.10.0')
  for(const tag of ['v2.4.0-beta.1','2.05.0','2.4','v-1.0.0','../../x','https://evil.test','2.4.0+build','9999999.0.0']) assert.equal(stableVersion(tag),null)
  for(const r of [release('v2.5.0',{draft:true}),release('v2.5.0',{prerelease:true}),release('v2.5.0',{published_at:null}),release('v2.5.0',{published_at:'invalid'}),release('v2.5.0',{draft:undefined})]) assert.equal(normalizeRelease(r),null)
  const item=normalizeRelease(release('v2.5.0',{html_url:'https://evil.test',assets:[{browser_download_url:'https://evil.test'}]}))
  assert.equal(item.published_at,'2027-01-03T11:22:33.000Z');assert.equal(item.assets,undefined);assert.equal(item.html_url,undefined)
})
test('old archive wins even with a newer conflicting copy; dedup and numeric semver order',()=>{
  const newer=release('v2.5.0'),duplicate=release('2.5.0',{published_at:'2027-01-02T00:00:00Z'}),prior=release('v2.4.0',{body:'Do not overwrite'}),list=mergePublished(changelog,[newer,prior,duplicate,release('v2.10.0'),release('v99.0.0',{prerelease:true})])
  assert.deepEqual(list.slice(0,3).map(r=>r.version),['2.10.0','2.5.0','2.4.0'])
  assert.equal(list.filter(r=>r.version==='2.5.0').length,1)
  assert.deepEqual(list.filter(r=>!r.imported),changelog)
  assert.equal(list.find(r=>r.version==='2.4.0'),changelog[0])
})
test('published bilingual thematic headings are preserved without fabricated categories',()=>{
  const raw={...normalizeRelease(release('v2.5.0')),imported:true},ru=localizePublished(raw,'ru'),en=localizePublished(raw,'en')
  assert.equal(ru.noteLanguage,'ru');assert.equal(en.noteLanguage,'en')
  assert.equal(ru.sections[1].title,'Сообщения');assert.equal(en.sections[1].title,'Messages')
  assert.equal(ru.sections[1].type,null);assert.deepEqual(ru.changes.fixed,['Восстановили функцию']);assert.deepEqual(en.changes.fixed,['Restored feature'])
  assert(!JSON.stringify(ru.sections).includes('Original English'));assert(!JSON.stringify(en.sections).includes('Исходный русский'))
  assert.equal(en.sourceUrl,RELEASES_WEB+'/tag/v2.5.0')
  assert.equal(filterPublished(en,'all','original english').sections.length,1)
  assert.equal(filterPublished(en,'new',''),null)
  assert.deepEqual(filterPublished(en,'fixed','').sections.map(s=>s.title),['Fixed'])
})
test('missing translation, unknown language, empty notes, unsafe HTML and external links remain honest',()=>{
  const raw=normalizeRelease(release('v2.5.1',{body:'## Русский\n- Только оригинал [external](https://evil.test) <script>alert(1)</script> ![img](https://evil.test/p.png)'}))
  const en=localizePublished(raw,'en');assert.equal(en.noteLanguage,'ru');assert(en.highlights[0].includes('Только оригинал external <script>'));assert(!en.highlights[0].includes('https://evil.test'));assert.equal(en.sourceUrl,RELEASES_WEB+'/tag/v2.5.1')
  assert.equal(localizePublished(normalizeRelease(release('v2.5.1',{body:'Beschreibung ohne Kennzeichnung'})),'en').noteLanguage,'original')
  assert.deepEqual(localizePublished(normalizeRelease(release('v2.5.1',{body:'x'.repeat(70000)})),'en').sections,[])
  assert.deepEqual(parseReleaseNotes('## English\n### Fixed\n- A\n\n## Русский\n- Б').ru[0].items.map(i=>i.text),['Б'])
})
test('fixed public endpoint paginates without duplicate or credentials and excludes archive',async()=>{
  const calls=[];const rows=[release('v2.5.0'),release('v2.4.0'),...Array.from({length:28},(_,i)=>release('v1.0.'+(i+100),{draft:true}))]
  const result=await fetchPublishedReleases({archivedVersions:archived,fetcher:async(url,options)=>{calls.push({url,options});return {ok:true,json:async()=>calls.length===1?rows:[release('v2.10.0'),release('2.5.0',{published_at:'2027-01-01T00:00:00Z'}),release('v2.6.0-beta',{prerelease:true})]}}})
  assert.deepEqual(calls.map(c=>c.url),[RELEASES_API+'?per_page=30&page=1',RELEASES_API+'?per_page=30&page=2']);assert(calls.every(c=>c.options.credentials==='omit'&&c.options.referrerPolicy==='no-referrer'&&c.options.redirect==='error'&&c.options.signal instanceof AbortSignal));assert.deepEqual(result.map(r=>r.version),['2.10.0','2.5.0'])
})
test('rate limit, malformed data, pagination cap and timeout reject without partial success',async()=>{
  await assert.rejects(fetchPublishedReleases({fetcher:async()=>({ok:false,status:403})}),/403/)
  await assert.rejects(fetchPublishedReleases({fetcher:async()=>({ok:true,json:async()=>({error:'x'})})}),/Invalid/)
  let count=0;await assert.rejects(fetchPublishedReleases({fetcher:async()=>{count++;return{ok:true,json:async()=>Array.from({length:30},()=>release('v2.5.0'))}}}),/pagination/);assert.equal(count,10)
  await assert.rejects(fetchPublishedReleases({timeoutMs:10,fetcher:async(_url,{signal})=>new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(new Error('aborted')),{once:true}))}),/aborted/)
})
