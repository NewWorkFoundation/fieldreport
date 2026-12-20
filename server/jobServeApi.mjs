import {
  queryCampusInternships,
  queryOpenings,
  runSearchDiagnostic,
} from './jobServeClient.mjs'
import { SNAPSHOT_AUDIT, getSectorCoverageCaveat } from './jobServeData.mjs'

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
}

function sendJson(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'private, max-age=60')
  res.end(JSON.stringify(body))
}

function readJson(req) {
  if (req.body && typeof req.body === 'object') return Promise.resolve(req.body)
  return new Promise((resolve, reject) => {
    const chunks = []
    req.on('data', (chunk) => chunks.push(chunk))
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8')
        resolve(raw ? JSON.parse(raw) : {})
      } catch (err) {
        reject(err)
      }
    })
    req.on('error', reject)
  })
}

function searchParamsFrom(req) {
  const url = new URL(req.url || '/', 'http://localhost')
  return url.searchParams
}

export async function handleJobsOpenings(req, res) {
  setCors(res)
  if (req.method === 'OPTIONS') {
    res.statusCode = 204
    res.end()
    return
  }
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }
  const params = searchParamsFrom(req)
  const payload = await queryOpenings({
    soc: params.get('soc') || '',
    track: params.get('track') || '',
    cbsa: params.get('cbsa') || '',
    remote: params.get('remote') === '1' || params.get('remote') === 'true',
    freshOnly: params.get('freshOnly') === '1' || params.get('freshOnly') === 'true',
    includeStale: params.get('includeStale') === '1' || params.get('includeStale') === 'true',
    includeInternships: params.get('includeInternships') !== '0',
    roleKind: params.get('roleKind') || '',
    limit: Number(params.get('limit') || 12),
  })
  sendJson(res, 200, payload)
}

export async function handleJobsDiagnostic(req, res) {
  setCors(res)
  if (req.method === 'OPTIONS') {
    res.statusCode = 204
    res.end()
    return
  }
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }
  try {
    const body = await readJson(req)
    const direction = String(body?.direction || '').trim()
    if (!direction) {
      sendJson(res, 400, { error: 'Enter a direction, track, or company example to run the search check.' })
      return
    }
    const payload = await runSearchDiagnostic({
      direction,
      city: body?.city || '',
      remoteOk: body?.remoteOk !== false,
      recentApplications: body?.recentApplications || '',
    })
    sendJson(res, 200, payload)
  } catch {
    sendJson(res, 400, { error: 'Invalid JSON request body.' })
  }
}

export async function handleJobsInternships(req, res) {
  setCors(res)
  if (req.method === 'OPTIONS') {
    res.statusCode = 204
    res.end()
    return
  }
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }
  const params = searchParamsFrom(req)
  const payload = await queryCampusInternships({
    cip: params.get('cip') || '',
    track: params.get('track') || '',
    cbsa: params.get('cbsa') || '',
    mode: params.get('mode') || 'internship',
    remote: params.get('remote') === '1' || params.get('remote') === 'true',
  })
  sendJson(res, 200, payload)
}

const MCP_TOOLS = [
  {
    name: 'search_jobs',
    description: 'Search deduplicated early-career openings from dearCC job_serve with freshness, direct ATS flags, and BLS coverage caveats.',
    inputSchema: {
      type: 'object',
      properties: {
        soc: { type: 'string', description: 'Optional 6-digit SOC code (e.g. 15-1252)' },
        track: { type: 'string', description: 'Optional dearCC track (marketing, accounting, software_engineering, forward_deployed)' },
        cbsa: { type: 'string', description: 'Optional 5-digit CBSA metro code (e.g. 39580 for Raleigh-Cary)' },
        freshOnly: { type: 'boolean', description: 'Return only roles first seen in the last 48 hours' },
        remote: { type: 'boolean', description: 'Return only remote-eligible US roles' },
      },
    },
  },
  {
    name: 'get_market_pulse',
    description: 'Return dearCC snapshot metrics, AI expectation gap (entry vs senior), staleness share, and BLS representation caveat for a SOC code.',
    inputSchema: {
      type: 'object',
      properties: {
        soc: { type: 'string', description: '6-digit SOC code (e.g. 13-2011)' },
      },
      required: ['soc'],
    },
  },
  {
    name: 'estimate_pay_band',
    description: 'Return listed or cross-state RPP-anchored entry pay bands for a dearCC track or SOC code.',
    inputSchema: {
      type: 'object',
      properties: {
        soc: { type: 'string' },
        track: { type: 'string' },
      },
    },
  },
]

/** Read-only JSON-RPC 2.0 MCP endpoint for AI-native job seekers (Claude, ChatGPT, Cursor). */
export async function handleJobsMcp(req, res) {
  setCors(res)
  if (req.method === 'OPTIONS') {
    res.statusCode = 204
    res.end()
    return
  }
  if (req.method === 'GET') {
    sendJson(res, 200, {
      name: 'dearcc-fieldreport-jobs-mcp',
      protocol: 'jsonrpc-2.0',
      readOnly: true,
      snapshot: SNAPSHOT_AUDIT,
      tools: MCP_TOOLS,
    })
    return
  }
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }
  try {
    const rpc = await readJson(req)
    const id = rpc?.id ?? null
    const method = String(rpc?.method || '')

    if (method === 'tools/list') {
      sendJson(res, 200, { jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } })
      return
    }

    if (method === 'tools/call') {
      const name = String(rpc?.params?.name || '')
      const args = rpc?.params?.arguments || {}
      if (name === 'search_jobs') {
        const result = await queryOpenings({
          soc: args.soc || '',
          track: args.track || '',
          cbsa: args.cbsa || '',
          freshOnly: Boolean(args.freshOnly),
          remote: Boolean(args.remote),
          limit: 10,
        })
        sendJson(res, 200, {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: JSON.stringify(result) }],
            structuredContent: result,
          },
        })
        return
      }
      if (name === 'get_market_pulse') {
        const soc = String(args.soc || '15-1252')
        const caveat = getSectorCoverageCaveat(soc)
        const pulse = {
          soc,
          snapshot: SNAPSHOT_AUDIT,
          coverage_caveat: caveat,
        }
        sendJson(res, 200, {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: JSON.stringify(pulse) }],
            structuredContent: pulse,
          },
        })
        return
      }
      if (name === 'estimate_pay_band') {
        const resData = await queryOpenings({ soc: args.soc || '', track: args.track || '', limit: 10 })
        const mins = resData.openings.map((o) => o.salaryMin ?? o.salaryAnchorMin).filter((n) => typeof n === 'number')
        const maxs = resData.openings.map((o) => o.salaryMax ?? o.salaryAnchorMax).filter((n) => typeof n === 'number')
        const band = {
          mode: resData.mode,
          soc: args.soc || null,
          track: args.track || null,
          estimatedMin: mins.length ? Math.min(...mins) : null,
          estimatedMax: maxs.length ? Math.max(...maxs) : null,
          sampleCount: resData.openings.length,
          coverage_caveat: resData.coverageCaveat,
        }
        sendJson(res, 200, {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: JSON.stringify(band) }],
            structuredContent: band,
          },
        })
        return
      }
      sendJson(res, 200, {
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Unknown tool: ${name}` },
      })
      return
    }

    sendJson(res, 200, {
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Unsupported method: ${method}` },
    })
  } catch {
    sendJson(res, 400, { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } })
  }
}

/** Vite dev middleware mirroring api/jobs/*.js on Vercel. */
export function jobServeApiPlugin() {
  return {
    name: 'job-serve-api',
    configureServer(server) {
      server.middlewares.use('/api/jobs/openings', (req, res) => {
        void handleJobsOpenings(req, res)
      })
      server.middlewares.use('/api/jobs/diagnostic', (req, res) => {
        void handleJobsDiagnostic(req, res)
      })
      server.middlewares.use('/api/jobs/internships', (req, res) => {
        void handleJobsInternships(req, res)
      })
      server.middlewares.use('/api/jobs/mcp', (req, res) => {
        void handleJobsMcp(req, res)
      })
    },
  }
}
