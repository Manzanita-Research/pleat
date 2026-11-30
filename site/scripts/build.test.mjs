import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { after, test } from 'node:test'

import { dispose, handler } from '../dist/server/index.js'

// NOTE: Cloudflare serves `dist/client` as static assets, with `404.html` for any path it
// has no file for. The server bundle is not deployed; it is the renderer that prerendered
// those files, so these tests read both.

const CLIENT = new URL('../dist/client/', import.meta.url)
const NOT_FOUND_TEXT = /There is no page at this address\./

const PAGES = [
  'index.html',
  'guide.html',
  'algebra.html',
  'theming.html',
  'generative.html',
  'reference.html',
  'ui-kit.html',
  'contrast.html',
  '404.html',
]

const readPage = file => readFile(new URL(file, CLIENT), 'utf8')

const requestPage = (path, method = 'GET') =>
  handler(
    new Request(`https://pleat.example${path}`, {
      method,
      headers: { accept: 'text/html' },
    }),
  )

after(() => dispose())

test('the build prerenders every page and nothing else', async () => {
  const files = (await readdir(CLIENT)).filter(file => file.endsWith('.html')).sort()
  assert.deepEqual(files, [...PAGES].sort())
})

for (const file of PAGES) {
  test(`${file} is prerendered with its Pleat rules and hydration state`, async () => {
    const html = await readPage(file)
    assert.match(html, /<style data-pleat>/)
    assert.match(html, /<div id="root">(?:<!--[^>]*-->)*<[a-z]/)
    assert.match(html, /id="state"/)
  })
}

test('Cloudflare receives the styled not-found page as 404.html', async () => {
  const html = await readPage('404.html')
  assert.match(html, NOT_FOUND_TEXT)
  assert.match(html, /<title[^>]*>Not found \| Pleat<\/title>/)
})

for (const path of ['/', '/guide', '/reference?section=style']) {
  test(`${path} renders a document with its Pleat rules`, async () => {
    const response = await requestPage(path)
    assert.equal(response.status, 200)
    assert.match(await response.text(), /data-pleat/)
  })
}

for (const path of ['/404', '/missing/nested-page']) {
  test(`${path} renders the styled not-found document with HTTP 404`, async () => {
    const response = await requestPage(path)
    assert.equal(response.status, 404)
    const html = await response.text()
    assert.match(html, /data-pleat/)
    assert.match(html, NOT_FOUND_TEXT)
  })
}

test('HEAD preserves the missing-page status without a body', async () => {
  const response = await requestPage('/missing', 'HEAD')
  assert.equal(response.status, 404)
  assert.equal(await response.text(), '')
})
