import type { AiImpactFile, Crosswalk, EloundouFile, EntryWageTrendFile, Major, Occupation, UnobviousPathsFile } from '../types'
import { assetUrl } from '../lib/assetUrl'
import { competitionLevelFromRatio } from '../lib/labels'
import { isRealMajor, majorDisplayName } from '../lib/majorName'

export async function fetchJson<T>(url: string): Promise<T> {
  let lastError: unknown
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(url, {
        cache: attempt > 0 ? 'reload' : import.meta.env.DEV ? 'no-cache' : 'force-cache',
      })
      if (!response.ok) throw new Error(`Failed to fetch ${url}: ${response.status}`)
      return await response.json() as T
    } catch (error) {
      lastError = error
      if (attempt < 2) await new Promise(resolve => setTimeout(resolve, 150 * (attempt + 1)))
    }
  }
  throw lastError
}

export async function loadCatalog(read: <T>(file: string) => Promise<T> = file => fetchJson(assetUrl('data/' + file))) {
  const errors: string[] = []
  // A missing optional dataset must not prevent the remaining reports from loading.
  async function load<T>(file: string, fallback: T): Promise<T> {
    try { return await read<T>(file) }
    catch (error) {
      errors.push(error instanceof Error ? error.message : `Failed to load ${file}`)
      return fallback
    }
  }
  const [majors, occupations, crosswalk, eloundouFile, aiImpactFile, wageTrendFile, unobviousFile] = await Promise.all([
    load<Major[]>('majors.json', []),
    load<Occupation[]>('occupations.json', []),
    load<Crosswalk>('crosswalk.json', {}),
    load<EloundouFile | null>('eloundou.json', null),
    load<AiImpactFile | null>('ai-impact.json', null),
    load<EntryWageTrendFile | null>('entry-wage-trend.json', null),
    load<UnobviousPathsFile | null>('unobvious-paths.json', null),
  ])
  return {
    majors: majors.filter(major => isRealMajor(major.cip)).map(major => ({ ...major, name: majorDisplayName(major.name) })),
    occupations: occupations.map(occ => ({ ...occ, competitionLevel: competitionLevelFromRatio(occ.graduatesPerOpening) })),
    crosswalk, eloundouFile, aiImpactFile, wageTrendFile, unobviousFile,
    error: errors.join('; ') || null,
  }
}
export type Catalog = Awaited<ReturnType<typeof loadCatalog>>
