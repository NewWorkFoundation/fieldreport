import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { initAnalytics } from './lib/analytics'
import { fetchJson, loadCatalog } from './data/catalog'
import type { StatesFile } from './types'
import { assetUrl } from './lib/assetUrl'
import { DataProvider } from './data/DataContext'

async function mount() {
  const root = document.getElementById('root')!
  // Keep the readable report on screen while its interactive data loads.
  const hasReport = root.hasChildNodes()
  const [catalog, states] = await Promise.all([
    hasReport ? loadCatalog() : undefined,
    hasReport && /\/map\/[^/]+\/?$/.test(location.pathname)
      ? fetchJson<StatesFile>(assetUrl('data/states.json')).catch(() => undefined)
      : undefined,
  ])
  createRoot(root).render(
    <StrictMode>
      <DataProvider initialCatalog={catalog} initialStates={states}><App /></DataProvider>
    </StrictMode>,
  )
}

initAnalytics()
void mount()
