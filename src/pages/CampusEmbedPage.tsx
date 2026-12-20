import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BrandMark } from '../components/BrandMark'
import { DocumentMeta } from '../components/DocumentMeta'
import {
  DEARCC_SPOTLIGHT_TRACKS,
  fetchCampusInternships,
  formatOpeningPay,
  type DearccTrackId,
  type OpeningsResponse,
} from '../lib/dearccTracks'

export function CampusEmbedPage() {
  const [params] = useSearchParams()
  const initialMode = params.get('mode') === 'new_grad' ? 'new_grad' : 'internship'
  const initialTrack = (params.get('track') as DearccTrackId | '') || ''
  const cbsa = params.get('cbsa') || ''
  const cip = params.get('cip') || ''

  const [mode, setMode] = useState<'internship' | 'new_grad'>(initialMode)
  const [track, setTrack] = useState<string>(initialTrack)
  const [remoteOnly, setRemoteOnly] = useState(params.get('remote') === '1')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [data, setData] = useState<(OpeningsResponse & { nonprofitAttribution?: string }) | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    fetchCampusInternships({ cip, track, cbsa, mode, remote: remoteOnly })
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
  }, [cip, track, cbsa, mode, remoteOnly])

  return (
    <div className="min-h-screen bg-page text-ink">
      <DocumentMeta
        title="Campus internships and new-grad openings | dearCC"
        description="Free zero-login internships and entry-level openings widget for college career centers by dearCC."
      />

      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
        {/* Compact embed header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <BrandMark size="sm" compact variant="field" />
            <span className="text-xs font-medium text-muted">Campus board · No login required</span>
          </div>
          {cbsa ? (
            <span className="rounded-md bg-paper px-2.5 py-1 font-mono text-xs text-ink">
              CBSA {cbsa}
            </span>
          ) : null}
        </div>

        <h1 className="mt-5 text-[27px] font-bold tracking-tight text-ink">
          Active internships and new-grad roles
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          Direct company postings only. Stale 60+ day listings are removed automatically.
        </p>

        {/* Zero-auth tabs: Internships | New grad / No experience | Remote only */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('internship')}
            aria-pressed={mode === 'internship'}
            className={`inline-flex min-h-9 items-center gap-2 rounded-lg border px-3.5 text-xs font-semibold ${
              mode === 'internship'
                ? 'border-ink bg-ink text-page'
                : 'border-border bg-card text-ink hover:border-ink'
            }`}
          >
            {mode === 'internship' ? <span className="h-2 w-2 rounded-full bg-coral" aria-hidden="true" /> : null}
            Internships
          </button>

          <button
            type="button"
            onClick={() => setMode('new_grad')}
            aria-pressed={mode === 'new_grad'}
            className={`inline-flex min-h-9 items-center gap-2 rounded-lg border px-3.5 text-xs font-semibold ${
              mode === 'new_grad'
                ? 'border-ink bg-ink text-page'
                : 'border-border bg-card text-ink hover:border-ink'
            }`}
          >
            {mode === 'new_grad' ? <span className="h-2 w-2 rounded-full bg-coral" aria-hidden="true" /> : null}
            New grad / No experience
          </button>

          <button
            type="button"
            onClick={() => setRemoteOnly((v) => !v)}
            aria-pressed={remoteOnly}
            className={`inline-flex min-h-9 items-center rounded-lg border px-3.5 text-xs font-semibold ${
              remoteOnly
                ? 'border-ink bg-ink text-page'
                : 'border-border bg-paper text-ink hover:border-ink'
            }`}
          >
            Remote only
          </button>

          <label className="sr-only" htmlFor="campus-track-select">
            Filter by track
          </label>
          <select
            id="campus-track-select"
            value={track}
            onChange={(e) => setTrack(e.target.value)}
            className="min-h-9 rounded-lg border border-border bg-page px-3 text-xs font-medium text-ink focus:border-ink focus:outline-none"
          >
            <option value="">All tracks</option>
            {DEARCC_SPOTLIGHT_TRACKS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        {/* Role cards with inline expansion */}
        <div className="mt-5">
          {loading && !data ? (
            <p className="py-8 text-sm text-muted">Loading campus openings...</p>
          ) : error ? (
            <p className="py-6 text-sm text-ink">{error}</p>
          ) : data && data.openings.length > 0 ? (
            <ul className="space-y-3">
              {data.openings.map((opening) => {
                const isOpen = expandedId === opening.id
                const pay = formatOpeningPay(opening)
                const locationText =
                  [opening.city, opening.state].filter(Boolean).join(', ') ||
                  (opening.remote ? 'Remote (US)' : 'US')
                const noDegree = /no degree/i.test(opening.educationMin || '')
                return (
                  <li key={opening.id} className="rounded-xl border border-border bg-card p-4">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : opening.id)}
                      aria-expanded={isOpen}
                      className="flex w-full items-start justify-between gap-3 text-left"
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
                          <span className="font-semibold text-ink">{opening.company}</span>
                          <span>·</span>
                          <span>{locationText}</span>
                          {noDegree ? (
                            <span className="rounded-md bg-paper px-2 py-0.5 text-[11px] font-medium text-ink">
                              No degree required
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 text-base font-bold text-ink">{opening.title}</p>
                        <p className="mt-1 font-mono text-xs text-muted tabular-nums">{pay.text}</p>
                      </div>
                      <span className="shrink-0 text-xs font-medium text-muted">
                        {isOpen ? 'Hide' : 'Details'}
                      </span>
                    </button>

                    {isOpen ? (
                      <div className="mt-3 border-t border-border pt-3 text-xs text-muted">
                        {opening.aiWorkflows.length > 0 ? (
                          <p>
                            <span className="font-semibold text-ink">What teams test for:</span>{' '}
                            {opening.aiWorkflows.join(' · ')}
                          </p>
                        ) : null}
                        {opening.aiTools.length > 0 ? (
                          <p className="mt-1">
                            <span className="font-semibold text-ink">Tools mentioned:</span>{' '}
                            {opening.aiTools.join(', ')}
                          </p>
                        ) : null}
                        <div className="mt-3 flex flex-wrap items-center gap-3">
                          {opening.applyUrl ? (
                            <a
                              href={opening.applyUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-10 items-center justify-center rounded-lg bg-black px-4 text-xs font-bold text-white no-underline hover:bg-coral hover:text-black"
                            >
                              Apply on company site →
                            </a>
                          ) : null}
                          <Link
                            to={`/build?track=${opening.track || 'software_engineering'}`}
                            className="text-xs font-semibold text-ink underline underline-offset-2 hover:text-coral"
                          >
                            Prep with a weekend brief
                          </Link>
                        </div>
                      </div>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          ) : (
            <div className="rounded-xl border border-border bg-paper p-5 text-sm text-muted">
              No openings match these filters right now. Try switching tracks or turning off Remote only.
            </div>
          )}
        </div>

        {/* 36px vertical category break before Game Plan CTA */}
        <div className="mt-9 rounded-xl border border-border bg-paper p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-bold text-ink">Need a full weekly search plan?</p>
              <p className="mt-1 text-xs text-muted">
                Build a private game plan with fresh roles, AI interview briefs, and free mentor support.
              </p>
            </div>
            <Link
              to={`/plan${track ? `?track=${track}` : ''}`}
              target="_top"
              className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-black px-5 text-sm font-bold text-white no-underline hover:bg-coral hover:text-black"
            >
              Build my game plan →
            </Link>
          </div>
          <p className="mt-4 border-t border-border pt-3 text-[11.5px] text-muted">
            {data?.nonprofitAttribution ||
              'Free tool by dearCC, a program of New Work Foundation, a 501(c)(3) nonprofit.'}
          </p>
        </div>
      </div>
    </div>
  )
}
