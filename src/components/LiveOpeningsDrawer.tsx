import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  fetchLiveOpenings,
  formatOpeningPay,
  getTrackMeta,
  inferTrackForCipOrSoc,
  type DearccTrackId,
  type OpeningsResponse,
} from '../lib/dearccTracks'

interface LiveOpeningsDrawerProps {
  cipCode?: string
  majorName?: string
  socCode?: string
  trackId?: DearccTrackId
  cbsaCode?: string
  heading?: string
}

export function LiveOpeningsDrawer({
  cipCode,
  majorName,
  socCode,
  trackId,
  cbsaCode,
  heading,
}: LiveOpeningsDrawerProps) {
  const resolvedTrack = trackId ?? inferTrackForCipOrSoc({ cip: cipCode, soc: socCode })
  const trackMeta = getTrackMeta(resolvedTrack)
  const [freshOnly, setFreshOnly] = useState(false)
  const [remoteOnly, setRemoteOnly] = useState(false)
  const [includeStale, setIncludeStale] = useState(false)
  const [showReceipts, setShowReceipts] = useState(false)
  const [data, setData] = useState<OpeningsResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    fetchLiveOpenings({
      soc: socCode || '',
      track: socCode ? '' : resolvedTrack,
      cbsa: cbsaCode || '',
      remote: remoteOnly,
      freshOnly,
      includeStale,
      limit: 6,
    })
      .then((res) => {
        if (!cancelled) setData(res)
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load openings.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [socCode, resolvedTrack, cbsaCode, remoteOnly, freshOnly, includeStale])

  const planSearch = new URLSearchParams()
  planSearch.set('track', resolvedTrack)
  if (majorName) planSearch.set('direction', `${majorName} (${trackMeta.label})`)
  if (cipCode) planSearch.set('cip', cipCode)

  return (
    <section
      aria-label="Live openings and hiring reality"
      className="mt-9 rounded-xl border border-border bg-card p-5 sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-muted">
            Live openings · {trackMeta.label}
          </p>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-ink sm:text-2xl">
            {heading || `Active early-career doors for ${majorName || trackMeta.label}`}
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">
            {trackMeta.doorNote}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowReceipts((v) => !v)}
          className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg border border-border bg-page px-3.5 text-xs font-medium text-ink hover:border-ink"
        >
          {showReceipts ? 'Hide receipts' : 'Receipts'}
        </button>
      </div>

      {/* Filter controls */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFreshOnly((v) => !v)}
          aria-pressed={freshOnly}
          className={`inline-flex min-h-9 items-center gap-2 rounded-md border px-3 text-xs font-medium transition-colors ${
            freshOnly
              ? 'border-ink bg-ink text-page'
              : 'border-border bg-paper text-ink hover:border-ink'
          }`}
        >
          <span className="h-2 w-2 rounded-full bg-coral" aria-hidden="true" />
          Fresh 48h only
        </button>

        <button
          type="button"
          onClick={() => setRemoteOnly((v) => !v)}
          aria-pressed={remoteOnly}
          className={`inline-flex min-h-9 items-center rounded-md border px-3 text-xs font-medium transition-colors ${
            remoteOnly
              ? 'border-ink bg-ink text-page'
              : 'border-border bg-paper text-ink hover:border-ink'
          }`}
        >
          Remote US only
        </button>

        <button
          type="button"
          onClick={() => setIncludeStale((v) => !v)}
          aria-pressed={includeStale}
          className={`inline-flex min-h-9 items-center rounded-md border px-3 text-xs font-medium transition-colors ${
            includeStale
              ? 'border-ink bg-ink text-page'
              : 'border-border bg-paper text-ink hover:border-ink'
          }`}
        >
          {includeStale
            ? 'Showing 60+ day listings'
            : `Hiding stale 60+ day listings${data?.staleHiddenCount ? ` (${data.staleHiddenCount})` : ''}`}
        </button>
      </div>

      {showReceipts && data ? (
        <div className="mt-4 rounded-lg border border-border bg-paper p-4 text-xs leading-relaxed text-muted">
          <p className="font-semibold text-ink">
            Data receipts ({data.mode === 'live' ? 'Live Neon job_serve' : `Verified snapshot ${data.snapshot.runId}`})
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-4">
            <li>
              Snapshot date: <span className="font-mono text-ink">{data.snapshot.snapshotDate}</span> ({data.snapshot.totalActiveListings.toLocaleString('en-US')} active US postings audited before deduplication).
            </li>
            <li>
              AI expectation gap: <span className="font-mono text-ink">{data.snapshot.aiMentionSeniorPct}%</span> of senior descriptions mention AI vs <span className="font-mono text-ink">{data.snapshot.aiMentionEntryPct}%</span> of entry descriptions.
            </li>
            <li>
              Freshness guard: <span className="font-mono text-ink">{data.snapshot.staleOver60dPct}%</span> of raw board listings sit open over 60 days and are hidden by default.
            </li>
            <li>
              Coverage caveat: {data.coverageCaveat.note}
            </li>
          </ul>
        </div>
      ) : null}

      {/* Thin-sector exit ramp banner when BLS representation is below 0.50x */}
      {data?.coverageCaveat.isThin ? (
        <div className="mt-4 rounded-lg border border-border bg-paper p-4">
          <p className="text-xs font-semibold text-ink">
            Honest coverage note ({data.coverageCaveat.sector})
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted">{data.coverageCaveat.note}</p>
          <div className="mt-2.5 flex flex-wrap gap-3">
            {data.coverageCaveat.exitRamps.map((ramp) => (
              <a
                key={ramp.url}
                href={ramp.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-ink underline underline-offset-2 hover:text-coral"
              >
                {ramp.label} →
              </a>
            ))}
          </div>
        </div>
      ) : null}

      {/* Openings list */}
      <div className="mt-5">
        {loading && !data ? (
          <p className="py-6 text-sm text-muted">Checking active openings...</p>
        ) : error ? (
          <p className="py-4 text-sm text-ink">{error}</p>
        ) : data && data.openings.length > 0 ? (
          <ul className="divide-y divide-border border-t border-b border-border">
            {data.openings.map((opening) => {
              const pay = formatOpeningPay(opening)
              const locationText =
                [opening.city, opening.state].filter(Boolean).join(', ') ||
                (opening.remote ? 'Remote (US)' : 'US')
              return (
                <li
                  key={opening.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                      {opening.freshness.state === 'fresh_48h' ? (
                        <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                          <span className="h-2 w-2 rounded-full bg-coral" aria-hidden="true" />
                          Fresh 48h
                        </span>
                      ) : (
                        <span>{opening.freshness.label}</span>
                      )}
                      <span>·</span>
                      <span className="font-medium text-ink">{opening.company}</span>
                      <span>·</span>
                      <span>{locationText}</span>
                      {opening.remote ? (
                        <span className="rounded-md bg-paper px-2 py-0.5 text-[11px] text-ink">
                          Remote eligible
                        </span>
                      ) : null}
                      {opening.roleKind === 'internship' ? (
                        <span className="rounded-md bg-paper px-2 py-0.5 text-[11px] font-medium text-ink">
                          Internship
                        </span>
                      ) : null}
                    </div>

                    <h3 className="mt-1 text-base font-bold text-ink">{opening.title}</h3>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                      <span className="font-mono tabular-nums text-ink">{pay.text}</span>
                      {opening.educationMin ? <span>· {opening.educationMin}</span> : null}
                      {opening.aiTools.length > 0 ? (
                        <span>· Tools: {opening.aiTools.slice(0, 3).join(', ')}</span>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {opening.applyUrl ? (
                      <a
                        href={opening.applyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-10 items-center justify-center rounded-lg border border-border bg-page px-3.5 text-xs font-semibold text-ink no-underline hover:border-ink"
                      >
                        Apply on company site →
                      </a>
                    ) : null}
                  </div>
                </li>
              )
            })}
          </ul>
        ) : (
          <div className="rounded-lg border border-border bg-paper p-4 text-sm text-muted">
            No openings match that filter combination right now. Try turning off Remote only or Fresh 48h only.
          </div>
        )}
      </div>

      {/* 36px category break before primary dearCC handoff */}
      <div className="mt-9 flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-bold text-ink">Turn these live openings into a weekly search plan</p>
          <p className="mt-1 text-xs text-muted">
            Run a 2-minute search check, see the AI interview bar, and export a private PDF plan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to={`/build?track=${resolvedTrack}`}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-page px-4 text-sm font-semibold text-ink no-underline hover:border-ink"
          >
            See weekend build briefs
          </Link>
          <Link
            to={`/plan?${planSearch.toString()}`}
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-black px-5 text-sm font-bold text-white no-underline hover:bg-coral hover:text-black"
          >
            Build my game plan →
          </Link>
        </div>
      </div>
    </section>
  )
}
