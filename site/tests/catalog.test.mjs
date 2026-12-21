import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const json = name => JSON.parse(read('public/data/' + name + '.json'))
const index = json('comedian-index')
const graph = json('graph')
const ids = new Set(index.map(row => row.slug))

test('directory rows and recommendations resolve to profiles', () => {
  assert.equal(ids.size, 383)
  assert.equal(index.reduce((sum, person) => sum + person.similar.length, 0), 3152)
  assert.equal(ids.size, index.length)
  for (const row of index) {
    assert.match(row.slug, /^[a-z0-9-]+$/)
    const profile = json('profiles/' + row.slug)
    assert.equal(profile.name, row.name)
    assert.equal(profile.slug, row.slug)
    for (const other of profile.similar) assert.ok(ids.has(other.slug))
  }
})
test('the complete graph is self-consistent and references hosted images', () => {
  assert.equal(graph.links.length, 2417)
  assert.equal(graph.clusters.length, 6)
  assert.deepEqual(new Set(graph.nodes.map(n => n.id)), ids)
  for (const n of graph.nodes) {
    if (n.id === 'shapel-lacey') {
      assert.equal(n.img, '/photos/shapel-lacey.svg')
      assert.ok(read('public' + n.img).includes('>SL<'))
      continue
    }
    const url = new URL(n.img)
    assert.equal(url.origin,'https://comedylineup.santiagoalonso.com')
    assert.equal(url.pathname, '/photos/' + n.id + '.jpg')
  }
  for (const link of graph.links) {
    assert.ok(ids.has(link.source) && ids.has(link.target))
  }
})
test('social card metadata is in the original HTML', () => {
  const html = read('index.html')
  assert.ok(html.includes('summary_large_image'))
  assert.ok(html.includes('property="og:image" content="https://'))
  assert.ok(html.includes('property="og:image:alt"'))
})
