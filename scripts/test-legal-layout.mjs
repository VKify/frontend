import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ru } from '../src/i18n/locales/ru.js'
import { en } from '../src/i18n/locales/en.js'
import { legalParagraphs, legalSectionIds, legalTextParts } from '../src/utils/legalDocument.js'

for (const [lang, dictionary] of [['ru',ru],['en',en]]) {
  for (const kind of ['privacy','terms']) {
    test(`${lang}/${kind}: stable IDs and exact legal text after paragraph layout`,()=>{
      const entries=dictionary.legal[kind].sections
      assert.equal(legalSectionIds[kind].length,entries.length)
      assert.equal(new Set(legalSectionIds[kind]).size,entries.length)
      for(const entry of entries){
        if(entry.content)assert.equal(legalParagraphs(entry.content,lang).join(' '),entry.content)
        for(const paragraph of legalParagraphs(entry.content,lang))assert.equal(legalTextParts(paragraph).map(x=>x.text).join(''),paragraph)
        for(const item of entry.items||[])assert.equal(legalTextParts(item).map(x=>x.text).join(''),item)
      }
    })
  }
}
test('original policy and terms dates remain unchanged',()=>{
  assert.equal(ru.legal.privacy.lastUpdated,'Последнее обновление: 30 ноября 2026')
  assert.equal(en.legal.privacy.lastUpdated,'Last updated: November 30, 2026')
  assert.equal(ru.legal.terms.lastUpdated,'Последнее обновление: 28 января 2026')
  assert.equal(en.legal.terms.lastUpdated,'Last updated: January 28, 2026')
})
test('contacts link only to addresses already explicitly stated in the document',()=>{
  for(const dictionary of [ru,en]){
    const privacy=legalTextParts(dictionary.legal.privacy.sections.at(-1).content).filter(p=>p.href)
    assert.deepEqual(privacy.map(x=>x.href),['https://t.me/VKify','https://vk.ru/vkify'])
    const terms=legalTextParts(dictionary.legal.terms.sections.at(-1).content).filter(p=>p.href)
    assert.deepEqual(terms.map(x=>x.href),['https://t.me/vkify','https://vk.com/vkify','https://github.com/VKify/'])
  }
})
