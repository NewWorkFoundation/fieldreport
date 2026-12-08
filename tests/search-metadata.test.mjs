import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { origin, publicPages, pageHtml, sitemap } from '../scripts/search-pages.mjs'

const file = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const template = file('index.html')
const config = JSON.parse(file('vercel.json'))
const pages = publicPages({
  majors: JSON.parse(file('public/data/majors.json')).filter(major => major.cip !== '99.9999'),
  occupations: JSON.parse(file('public/data/occupations.json')),
})

test('every canonical catalog URL maps to its own static report and sitemap entry', () => {
  const xml = sitemap(pages)
  assert.equal(new Set(pages.map(page => page.path)).size, pages.length)
  assert.equal(new Set(pages.map(page => page.file)).size, pages.length)
  assert.equal(xml.match(/<loc>/g).length, pages.length)
  for (const { path, file } of pages) {
    assert.ok(xml.includes(`<loc>${origin}${path}</loc>`))
    if (path === '/') { assert.equal(file, 'index.html'); continue }
    const [family, id] = path.slice(1).split('/')
    const param = { results: ':cip', map: ':soc' }[family]
    const rule = config.rewrites.find(r => r.source === (param ? `/${family}/${param}` : path))
    assert.equal(param ? rule.destination.replace(param, id) : rule.destination, '/' + file)
  }
  for (const path of ['/v2', '/v3/roles/report', '/v4', '/results/99.9999']) {
    assert.ok(!pages.some(page => page.path === path))
  }
})

test('HTML preserves rendered facts, canonical, social metadata, escaping and preview exclusions', () => {
  const report = { title: 'Math & Science', description: 'Pay for "R&D"', body: '<h1>Math &amp; Science</h1>' }
  for (const preview of [false, true]) {
    const shell = preview ? template.replace('<head>', '<head><meta name="robots" content="noindex, follow" />') : template
    const html = pageHtml(shell, '/results/11.0701', report)
    assert.ok(html.includes('<title>Math &amp; Science</title>'))
    assert.ok(html.includes('Pay for &quot;R&amp;D&quot;'))
    assert.ok(html.includes(report.body))
    assert.ok(html.includes(`rel="canonical" href="${origin}/results/11.0701"`))
    assert.ok(html.includes(`property="og:url" content="${origin}/results/11.0701"`))
    assert.equal(html.includes('content="noindex'), preview)
  }
  assert.ok(!template.includes('rel="canonical"'))
})

test('only interactive routes fall back to the shell, with indexing exclusions intact', () => {
  assert.ok(!config.rewrites.some(rule => rule.source === '/:path*' || rule.source.startsWith('/((')))
  for (const path of ['/v3/roles/report', '/v2/results/:cip', '/results/:cip/:place', '/dev/emails']) {
    assert.equal(config.rewrites.find(rule => rule.source === path)?.destination, '/shell.html')
  }
  for (const path of ['/dev/:path*', '/v4/:path*', '/v2/results/:path*', '/v3/results/:path*', '/v3/roles/report', '/results/:cip/:place']) {
    assert.ok(config.headers.some(rule => rule.source === path && rule.headers.some(header => /noindex/.test(header.value))))
  }
})
