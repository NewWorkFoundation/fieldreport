import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { loadCatalog, renderReport } from '../dist-ssr/entry-server.js'
import { publicPages, pageHtml, sitemap } from './search-pages.mjs'

const readData = async file => JSON.parse(await readFile('public/data/' + file, 'utf8'))
const catalog = await loadCatalog(readData)
if (catalog.error) throw new Error(catalog.error)
const states = await readData('states.json')
const template = await readFile('dist/index.html', 'utf8')
const pages = publicPages(catalog)
await mkdir('dist/search-pages/results', { recursive: true })
await mkdir('dist/search-pages/map', { recursive: true })
await writeFile('dist/shell.html', template)
for (const { path, file } of pages) {
  const report = renderReport(path, catalog, states)
  await writeFile('dist/' + file, pageHtml(template, path, report))
}
await writeFile('dist/sitemap.xml', sitemap(pages))
console.log(`Generated ${pages.length} public pages and their sitemap`)
