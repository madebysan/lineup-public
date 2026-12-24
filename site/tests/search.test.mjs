import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {useCatalogFilters} from '../src/hooks/useCatalogFilters.js'

const comedians = JSON.parse(readFileSync(new URL('../public/data/comedian-index.json', import.meta.url), 'utf8'))

function search(query) {
  let found
  renderToStaticMarkup(createElement(() => {
    found = useCatalogFilters({ comedians, mode: 'graph', query })
    return null
  }))
  return found.map(person => person.name)
}

// The search as it was before spellings were folded: lowercase only.
function exactSearch(query) {
  const wanted = query.trim().toLowerCase()
  return comedians.filter(person => [
    person.name, person.style_description, person.style_summary,
    ...(person.persona || []), ...(person.delivery || []), ...(person.topics || []), ...(person.mood_tags || []),
  ].filter(Boolean).join(' ').toLowerCase().includes(wanted)).map(person => person.name)
}

test('plain spellings, curly apostrophes and missing dots find the person first', () => {
  for (const [query, name] of [
    ['eric andre', 'Eric André'],
    ['Dulce Sloan', 'Dulcé Sloan'],
    ['dara o briain', 'Dara Ó Briain'],
    ['patrice o’neal', "Patrice O'Neal"],
    ['chris d’elia', "Chris D'Elia"],
    ['conner o‘malley', "Conner O'Malley"],
    ['louis ck', 'Louis C.K.'],
    ['dl hughley', 'D.L. Hughley'],
    ['eric andre\u0301', 'Eric André'],
    [' louis c.k. ', 'Louis C.K.'],
  ]) assert.equal(search(query)[0], name, query)
})

test('every name and tag still finds at least the same people', () => {
  const words = new Set(comedians.flatMap(person => [
    person.name, ...person.name.split(' '),
    ...(person.persona || []), ...(person.delivery || []), ...(person.topics || []), ...(person.mood_tags || []),
  ]))
  assert.ok(words.size > 383)
  for (const word of words) {
    const found = new Set(search(word))
    const before = exactSearch(word)
    assert.ok(before.length, word)
    assert.deepEqual(before.filter(name => !found.has(name)), [], word)
  }
  for (const { name } of comedians) assert.equal(search(name)[0], name)
})

test('names spelled exactly as typed come first', () => {
  for (const [query, name] of [['C.K.', 'Louis C.K.'], ['D.L.', 'D.L. Hughley'], ['Ó', 'Dara Ó Briain']]) {
    assert.equal(search(query)[0], name, query)
  }
})

test('name matches come before other matches, however the name is typed', () => {
  for (const query of ['bill', 'andre', 'dl', 'o’']) {
    const byName = search(query).map(name => matchesName(name, query))
    assert.ok(byName[0], query)
    assert.equal(byName.lastIndexOf(true), byName.filter(Boolean).length - 1, query)
  }
  assert.equal(search('  ').length, comedians.length)
  assert.deepEqual(search('zzzz'), [])
})

function matchesName(name, query) {
  const letters = text => text.normalize('NFD').toLowerCase().replace(/[\u0300-\u036f.]/g, '').replace(/’/g, "'")
  return letters(name).includes(letters(query))
}
