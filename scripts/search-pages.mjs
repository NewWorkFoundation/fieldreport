export const origin = 'https://fieldreport.dearcc.org'

export function publicPages(catalog) {
  return [
    { path: '/', file: 'index.html' },
    { path: '/receipts', file: 'search-pages/receipts.html' },
    { path: '/graphic', file: 'search-pages/graphic.html' },
    { path: '/v3/roles', file: 'search-pages/roles.html' },
    { path: '/majors', file: 'search-pages/majors.html' },
    { path: '/occupations', file: 'search-pages/occupations.html' },
    ...catalog.majors.map(({ cip }) => ({ path: '/results/' + cip, file: `search-pages/results/${cip}.html` })),
    ...catalog.occupations.map(({ soc }) => ({ path: '/map/' + soc, file: `search-pages/map/${soc}.html` })),
  ]
}

const escape = value => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export function pageHtml(html, path, { title, description, body }) {
  const url = origin + path
  return html
    .replace(/<title>[^<]*<\/title>/, () => `<title>${escape(title)}</title>`)
    .replace(/(<meta\s+(?:name|property)="(?:og:title|twitter:title)"\s+content=")[^"]*/g, (_, prefix) => prefix + escape(title))
    .replace(/(<meta\s+(?:name|property)="(?:description|og:description|twitter:description)"\s+content=")[^"]*/g, (_, prefix) => prefix + escape(description))
    .replace('</head>', () => `<link rel="canonical" href="${url}" /><meta property="og:url" content="${url}" /></head>`)
    .replace('<div id="root"></div>', () => `<div id="root">${body}</div>`)
}

export function sitemap(pages) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(({ path }) => `  <url><loc>${origin}${path}</loc></url>`).join('\n')}\n</urlset>\n`
}
