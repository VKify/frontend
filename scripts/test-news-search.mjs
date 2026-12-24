import { test } from 'node:test'
import assert from 'node:assert/strict'
import { news } from '../src/data/news.js'
import { searchNews } from '../src/utils/newsSearch.js'
const ids = results => results.map(hit => hit.post.slug)
const clean = text => text.replace(/\*\*/g, '').replace(/\s+/gu,' ').trim()
const assertVerbatim = (hit,lang) => {
  assert(hit.snippet)
  const blocks = hit.post.translations[lang].blocks.flatMap(b=>b.type==='ul'?b.items:[b.text]).map(clean)
  assert(blocks.some(text=>text.includes(hit.snippet.replace(/^…|…$/gu,''))))
}

test('no query preserves all ten original posts and editorial ordering', () => {
  assert.deepEqual(ids(searchNews(news,'  ','ru')),news.map(p=>p.slug))
  assert(searchNews(news,'','en').every(hit=>hit.snippet===null))
})
test('local body-only queries find Lampa and show a verbatim relevant fragment', () => {
  for(const [query,lang] of [['прокси','ru'],['proxy','en']]){
    const hits=searchNews(news,query,lang);assert.deepEqual(ids(hits),['vkify-lampa-launch']);assertVerbatim(hits[0],lang);assert(hits[0].snippet.toLowerCase().includes(query))
  }
})
test('title match outranks body match in either language', () => {
  for(const [query,lang] of [['эквалайзер','ru'],['equalizer','en']]){
    const hits=searchNews(news,query,lang);assert.deepEqual(ids(hits),['equalizer','vkify-2-0-0']);assert.equal(hits[0].snippet,null);assertVerbatim(hits[1],lang)
  }
})
test('nonadjacent terms match across the title and excerpt regardless of order', () => {
  assert.deepEqual(ids(searchNews(news,'кадры меню','ru')),['vkify-2-2-0'])
  assert.deepEqual(ids(searchNews(news,'navigation frames','en')),['vkify-2-2-0'])
})
test('normalization handles Cyrillic е/ё, casing, punctuation and versions', () => {
  assert.deepEqual(ids(searchNews(news,'ОБНОВЛЕННЫЙ','ru')),['vkify-2-2-0'])
  assert.deepEqual(ids(searchNews(news,'VKIFY 2.2.0','en')),['vkify-2-2-0'])
  assert.deepEqual(ids(searchNews(news,'  прокси!  ','ru')),['vkify-lampa-launch'])
})
test('equally relevant titles keep publication order, not repetition count', () => {
  assert.deepEqual(ids(searchNews(news,'VKify','en').filter(hit=>hit.post.category==='release')),['music-visualizer-and-web-wallpapers-1-8-6','audio-ad-blocking-1-8-5','firefox-support'])
})
test('unknown tokens and punctuation-only input return no results', () => {
  assert.deepEqual(searchNews(news,'__unique_nonexistent_query_428a__','ru'),[])
  assert.deepEqual(searchNews(news,'...','en'),[])
  assert.deepEqual(searchNews(news,'proxy __unique_nonexistent_query_428a__','en'),[])
})
test('search does not mutate original news or translations', () => {
  const before=JSON.stringify(news);for(const q of ['прокси','эквалайзер','VKify','proxy'])searchNews(news,q,'ru');assert.equal(JSON.stringify(news),before)
})
