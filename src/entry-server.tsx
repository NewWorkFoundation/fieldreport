import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import { AppRoutes } from './App'
import { StaticMetadata } from './lib/staticMetadata'
import { DataProvider } from './data/DataContext'
import { type Catalog } from './data/catalog'
import type { StatesFile } from './types'
export { loadCatalog } from './data/catalog'

export function renderReport(path: string, catalog: Catalog, states: StatesFile) {
  let title = ''
  let description = ''
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  const body = renderToString(
    <StaticRouter location={base + path} basename={base}>
      <StaticMetadata.Provider value={(t, d) => { title = t; description = d }}>
        <DataProvider initialCatalog={catalog} initialStates={states}><AppRoutes /></DataProvider>
      </StaticMetadata.Provider>
    </StaticRouter>,
  )
  if (!title || !description) throw new Error(`Missing report metadata for ${path}`)
  return { body, title, description }
}
