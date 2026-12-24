import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {reloadOnce, reloadWhenOnline} from '../src/lib/reloadPage.js'

test('missing scripts and data are not answered with the home page', () => {
  const { rewrites } = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
  const rewritten = path => rewrites.some(rule => new RegExp('^' + rule.source + '$').test(path))
  for (const path of ['/assets/nope-123.js', '/data/nope.json', '/data/profiles/nobody.json']) {
    assert.equal(rewritten(path), false, path)
  }
  for (const path of ['/', '/graph', '/browse', '/about', '/comedian/bill-burr', '/anything/else', '/database']) {
    assert.equal(rewritten(path), true, path)
  }
})

function visit({ onLine = true, storage = new Map() } = {}) {
  let reloads = 0
  const globals = {
    navigator: { onLine },
    window: { location: { reload: () => { reloads += 1 } } },
    sessionStorage: storage && {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
    },
  }
  for (const [name, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, name, {
      configurable: true,
      get() {
        if (!value) throw new Error('storage is blocked')
        return value
      },
    })
  }
  return () => reloads
}

test('a missing file reloads the page once per build', () => {
  const reloads = visit()
  reloadOnce('/assets/index-a.js')
  reloadOnce('/assets/index-a.js')
  assert.equal(reloads(), 1)
  reloadOnce('/assets/index-b.js')
  reloadOnce('/assets/index-b.js')
  assert.equal(reloads(), 2)
})

test('no automatic reload offline or without session storage', () => {
  const offline = visit({ onLine: false })
  reloadOnce('/assets/index-a.js')
  reloadWhenOnline()
  assert.equal(offline(), 0)
  const blocked = visit({ storage: null })
  reloadOnce('/assets/index-a.js')
  assert.equal(blocked(), 0)
  reloadWhenOnline()
  assert.equal(blocked(), 1)
})
