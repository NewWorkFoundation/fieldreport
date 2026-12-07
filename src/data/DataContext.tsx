import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type {
  AiImpactFile,
  AiImpactScore,
  Crosswalk,
  EloundouFile,
  EloundouScore,
  EntryWageTrend,
  Major,
  Occupation,
  StatesFile,
  UnobviousPath,
} from '../types'
import { assetUrl } from '../lib/assetUrl'
import { fetchJson, loadCatalog, type Catalog } from './catalog'

interface DataContextValue {
  majors: Major[]
  occupations: Occupation[]
  occupationsBySoc: Map<string, Occupation>
  crosswalk: Crosswalk
  eloundouBySoc: Map<string, EloundouScore>
  eloundouMeta: Omit<EloundouFile, 'bySoc'> | null
  aiImpactBySoc: Map<string, AiImpactScore>
  aiImpactMeta: Omit<AiImpactFile, 'bySoc'> | null
  wageTrendBySoc: Map<string, EntryWageTrend>
  unobviousByCip: Map<string, UnobviousPath>
  unobviousByCip4: Map<string, UnobviousPath>
  unobviousByCip2: Map<string, UnobviousPath>
  stateData: StatesFile | null
  loading: boolean
  error: string | null
  loadStateData: () => Promise<void>
}

const DataContext = createContext<DataContextValue | null>(null)

const emptyCatalog = {
  majors: [], occupations: [], crosswalk: {}, eloundouFile: null,
  aiImpactFile: null, wageTrendFile: null, unobviousFile: null, error: null,
}

export function DataProvider({ children, initialCatalog, initialStates }: {
  children: ReactNode
  initialCatalog?: Catalog
  initialStates?: StatesFile
}) {
  const [catalog, setCatalog] = useState(initialCatalog)
  const { majors, occupations, crosswalk, eloundouFile, aiImpactFile, wageTrendFile, unobviousFile, error } = catalog ?? emptyCatalog
  const loading = !catalog
  const [stateData, setStateData] = useState<StatesFile | null>(initialStates ?? null)
  const stateDataRef = useRef<StatesFile | null>(initialStates ?? null)
  const stateLoadingRef = useRef(false)

  useEffect(() => {
    if (initialCatalog) return
    let cancelled = false
    void loadCatalog().then(data => { if (!cancelled) setCatalog(data) })
    return () => { cancelled = true }
  }, [initialCatalog])

  const loadStateData = useCallback(async () => {
    if (stateDataRef.current || stateLoadingRef.current) return
    stateLoadingRef.current = true
    try {
      const data = await fetchJson<StatesFile>(assetUrl('data/states.json'))
      stateDataRef.current = data
      setStateData(data)
    } catch (err) {
      console.error('Failed to load state data:', err)
    } finally {
      stateLoadingRef.current = false
    }
  }, [])

  const occupationsBySoc = useMemo(() => {
    const map = new Map<string, Occupation>()
    for (const occ of occupations) map.set(occ.soc, occ)
    return map
  }, [occupations])

  const eloundouBySoc = useMemo(() => {
    const map = new Map<string, EloundouScore>()
    if (!eloundouFile) return map
    for (const [soc, score] of Object.entries(eloundouFile.bySoc)) map.set(soc, score)
    return map
  }, [eloundouFile])

  const eloundouMeta = useMemo(() => {
    if (!eloundouFile) return null
    const { bySoc: _, ...meta } = eloundouFile
    return meta
  }, [eloundouFile])

  const aiImpactBySoc = useMemo(() => {
    const map = new Map<string, AiImpactScore>()
    if (!aiImpactFile) return map
    for (const [soc, score] of Object.entries(aiImpactFile.bySoc)) map.set(soc, score)
    return map
  }, [aiImpactFile])

  const aiImpactMeta = useMemo(() => {
    if (!aiImpactFile) return null
    const { bySoc: _, ...meta } = aiImpactFile
    return meta
  }, [aiImpactFile])

  const wageTrendBySoc = useMemo(() => {
    const map = new Map<string, EntryWageTrend>()
    if (!wageTrendFile) return map
    for (const [soc, row] of Object.entries(wageTrendFile.bySoc)) map.set(soc, row)
    return map
  }, [wageTrendFile])

  const unobviousByCip = useMemo(() => {
    const map = new Map<string, UnobviousPath>()
    if (!unobviousFile?.cip6) return map
    for (const path of unobviousFile.cip6) {
      if (path.cip) map.set(path.cip, path)
    }
    return map
  }, [unobviousFile])

  const unobviousByCip4 = useMemo(() => {
    const map = new Map<string, UnobviousPath>()
    if (!unobviousFile) return map
    for (const path of unobviousFile.paths) {
      if (path.cip4) map.set(path.cip4, path)
    }
    return map
  }, [unobviousFile])

  const unobviousByCip2 = useMemo(() => {
    const map = new Map<string, UnobviousPath>()
    if (!unobviousFile?.cip2) return map
    for (const path of unobviousFile.cip2) {
      if (path.cip2) map.set(path.cip2, path)
    }
    return map
  }, [unobviousFile])

  const value = useMemo(
    () => ({
      majors,
      occupations,
      occupationsBySoc,
      crosswalk,
      eloundouBySoc,
      eloundouMeta,
      aiImpactBySoc,
      aiImpactMeta,
      wageTrendBySoc,
      unobviousByCip,
      unobviousByCip4,
      unobviousByCip2,
      stateData,
      loading,
      error,
      loadStateData,
    }),
    [
      majors,
      occupations,
      occupationsBySoc,
      crosswalk,
      eloundouBySoc,
      eloundouMeta,
      aiImpactBySoc,
      aiImpactMeta,
      wageTrendBySoc,
      unobviousByCip,
      unobviousByCip4,
      unobviousByCip2,
      stateData,
      loading,
      error,
      loadStateData,
    ],
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData() {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used within DataProvider')
  return ctx
}
