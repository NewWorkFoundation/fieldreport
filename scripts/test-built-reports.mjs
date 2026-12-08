import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { origin, publicPages, sitemap } from './search-pages.mjs'
import { loadCatalog } from '../dist-ssr/entry-server.js'

const read = path => readFile(path, 'utf8')
const catalog = await loadCatalog(async file => JSON.parse(await read('public/data/' + file)))
const pages = publicPages(catalog)

test('all generated pages have their own HTML, metadata and production canonical', async () => {
  assert.equal(await read('dist/sitemap.xml'), sitemap(pages))
  for (const { file, path } of pages) {
    const html = await read('dist/' + file)
    assert.equal(html.match(/rel="canonical"/g)?.length, 1, path)
    assert.ok(html.includes(`rel="canonical" href="${origin}${path}"`), path)
    assert.match(html, /<title>[^<]+<\/title>/)
    assert.doesNotMatch(html, /<div id="root"><\/div>/)
    if (path.startsWith('/results/') || path.startsWith('/map/')) {
      assert.match(html, /<h1\b/)
      const disclosures = Array.from(html.matchAll(/<details\b[^>]*>(.*?)<\/details>/gs), match => match[1])
      if (path.startsWith('/results/')) {
        assert.ok(disclosures.some(note => note.includes('Whether the door into this occupation is getting harder or easier')), path)
      } else {
        assert.ok(disclosures.some(note => note.includes('aria-label="About AI exposure"') &&
          /<\/summary><span[^>]*>[^<]+<\/span>/.test(note)), path)
      }
      assert.ok(html.includes(path.split('/').pop()), path)
    }
  }
})

test('the homepage, directories, major and state figures are usable without JavaScript', async () => {
  const home = await read('dist/index.html')
  assert.match(home, /href="\/majors"/)
  assert.match(home, /href="\/occupations"/)
  for (const [kind, family, count] of [
    ['majors', 'results', catalog.majors.length], ['occupations', 'map', catalog.occupations.length],
  ]) {
    const directory = await read(`dist/search-pages/${kind}.html`)
    assert.equal(new Set(directory.match(new RegExp(`href="/${family}/[^"]+"`, 'g'))).size, count)
  }
  const major = await read('dist/search-pages/results/11.0701.html')
  assert.match(major, /Computer Science/)
  assert.match(major, /Projected openings/)
  assert.match(major, /href="\/map\/15-1252[?"]/)
  const occupation = await read('dist/search-pages/map/15-1252.html')
  const states = JSON.parse(await read('public/data/states.json'))
  assert.ok(occupation.includes(new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(states.CA.occupations['15-1252'].medianSalary)))
  assert.match(occupation, /California/)
})
