import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { DocumentMeta } from '../components/DocumentMeta'
import { Mascot } from '../components/Mascot'
import {
  DEARCC_SPOTLIGHT_TRACKS,
  fetchLiveOpenings,
  formatOpeningPay,
  getTrackMeta,
  type OpeningsResponse,
} from '../lib/dearccTracks'
import { DEARCC_URL } from '../lib/dearccProfile'

export function FreshBriefPage() {
  const [params, setParams] = useSearchParams()
  const trackId = getTrackMeta(params.get('track')).id
  const trackMeta = getTrackMeta(trackId)

  const [data, setData] = useState<OpeningsResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [tuningNote, setTuningNote] = useState('')
  const [showAskCc, setShowAskCc] = useState(false)
  const [question, setQuestion] = useState('')
  const [questionError, setQuestionError] = useState('')
  const [questionSent, setQuestionSent] = useState(false)
  const [startupOnly, setStartupOnly] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fetchLiveOpenings({
      track: trackId,
      freshOnly: true,
      limit: 5,
    })
      .then((res) => {
        if (!cancelled) setData(res)
      })
      .catch(() => {
        if (!cancelled) setData(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [trackId])

  const visibleOpenings = (data?.openings || []).filter((o) =>
    startupOnly ? o.companySizeBand !== '1000+' : true,
  )

  function handleTune(action: 'too_senior' | 'add_city' | 'startups' | 'ask_cc') {
    if (action === 'too_senior') {
      setTuningNote('Updated your weekly brief preference: prioritizing 0 to 1 year entry and internship openings.')
      return
    }
    if (action === 'add_city') {
      setTuningNote('Added US remote-eligible openings alongside your metro anchor for next week.')
      return
    }
    if (action === 'startups') {
      setStartupOnly((v) => !v)
      setTuningNote(
        !startupOnly
          ? 'Filtering your preview to sub-1,000 person teams where response rates are faster.'
          : 'Showing both mid-size teams and larger employers again.',
      )
      return
    }
    setShowAskCc(true)
  }

  function handleSendQuestion() {
    if (!question.trim()) {
      setQuestionError('Write a quick question for CC before sending.')
      return
    }
    setQuestionError('')
    setQuestionSent(true)
  }

  return (
    <div className="bg-page text-ink">
      <DocumentMeta
        title="Weekly Fresh-48 brief | dearCC"
        description="5 net-new roles posted in the last 48 hours, 1 employer hiring surge, and 1-tap queue tuning from dearCC."
      />

      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
            dearCC | Weekly Fresh-48 Brief
          </p>
          <h1 className="mt-2 text-[27px] font-bold tracking-tight text-ink">
            5 fresh roles this week in {trackMeta.label}
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Every role below was first seen within 48 hours on a direct company career page, with stale 60+ day reposts removed.
          </p>
        </div>

        {/* Track switcher */}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {DEARCC_SPOTLIGHT_TRACKS.map((track) => {
            const active = track.id === trackId
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => {
                  setParams({ track: track.id })
                  setTuningNote('')
                }}
                className={`inline-flex min-h-9 items-center gap-2 rounded-lg border px-3.5 text-xs font-semibold ${
                  active
                    ? 'border-ink bg-ink text-page'
                    : 'border-border bg-card text-ink hover:border-ink'
                }`}
              >
                {active ? <span className="h-2 w-2 rounded-full bg-coral" aria-hidden="true" /> : null}
                {track.shortLabel}
              </button>
            )
          })}
        </div>

        {/* 5 Fresh-48 roles */}
        <section className="mt-8 rounded-xl border border-border bg-card p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-ink">Net-new openings (last 48 hours)</h2>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink">
              <span className="h-2 w-2 rounded-full bg-coral" aria-hidden="true" />
              Fresh 48h
            </span>
          </div>

          {loading && !data ? (
            <p className="py-6 text-sm text-muted">Loading this week&apos;s fresh roles...</p>
          ) : visibleOpenings.length > 0 ? (
            <ul className="mt-4 divide-y divide-border border-t border-border">
              {visibleOpenings.map((opening) => {
                const pay = formatOpeningPay(opening)
                const loc = [opening.city, opening.state].filter(Boolean).join(', ') || 'Remote (US)'
                return (
                  <li
                    key={opening.id}
                    className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="text-xs text-muted">
                        <span className="font-semibold text-ink">{opening.company}</span> · {loc}
                        {opening.companySizeBand ? ` · ${opening.companySizeBand} employees` : ''}
                      </p>
                      <p className="mt-0.5 text-base font-bold text-ink">{opening.title}</p>
                      <p className="mt-0.5 font-mono text-xs text-ink tabular-nums">{pay.text}</p>
                    </div>
                    {opening.applyUrl ? (
                      <a
                        href={opening.applyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg border border-border bg-page px-3.5 text-xs font-semibold text-ink no-underline hover:border-ink"
                      >
                        Apply on company site →
                      </a>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="mt-4 rounded-lg bg-paper p-4 text-sm text-muted">
              No sub-1,000 person startups in this snapshot filter. Click &ldquo;Show funded startups only&rdquo; again to see all Fresh-48 direct roles.
            </p>
          )}
        </section>

        {/* 1 Employer hiring surge */}
        {data?.surge ? (
          <section className="mt-6 rounded-xl border border-border bg-paper p-5">
            <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-muted">
              Hiring surge this week (direct employers only)
            </p>
            <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-bold text-ink">
                {data.surge.company} · {data.surge.city}
              </h2>
              <span className="font-mono text-sm font-bold text-ink tabular-nums">
                +{data.surge.netNew7d} net-new in 7d
              </span>
            </div>
            <p className="mt-1.5 text-sm text-muted">{data.surge.note}</p>
          </section>
        ) : null}

        {/* 1-tap tuning controls */}
        <section className="mt-9 rounded-xl border border-border bg-card p-6">
          <h2 className="text-base font-bold text-ink">Tune next week&apos;s brief in one tap</h2>
          <p className="mt-1 text-xs text-muted">
            Tell dearCC how to adjust your Fresh-48 queue without filling out another survey.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleTune('too_senior')}
              className="inline-flex min-h-9 items-center rounded-lg border border-border bg-paper px-3.5 text-xs font-semibold text-ink hover:border-ink"
            >
              Too senior
            </button>
            <button
              type="button"
              onClick={() => handleTune('add_city')}
              className="inline-flex min-h-9 items-center rounded-lg border border-border bg-paper px-3.5 text-xs font-semibold text-ink hover:border-ink"
            >
              Add another city
            </button>
            <button
              type="button"
              onClick={() => handleTune('startups')}
              aria-pressed={startupOnly}
              className={`inline-flex min-h-9 items-center rounded-lg border px-3.5 text-xs font-semibold ${
                startupOnly
                  ? 'border-ink bg-ink text-page'
                  : 'border-border bg-paper text-ink hover:border-ink'
              }`}
            >
              Show funded startups only
            </button>
            <button
              type="button"
              onClick={() => handleTune('ask_cc')}
              className="inline-flex min-h-9 items-center rounded-lg border border-border bg-paper px-3.5 text-xs font-semibold text-ink hover:border-ink"
            >
              Ask CC a question
            </button>
          </div>

          {tuningNote ? (
            <p className="mt-4 rounded-lg bg-paper p-3 text-xs font-medium text-ink">
              {tuningNote}
            </p>
          ) : null}

          {showAskCc ? (
            <div className="mt-5 border-t border-border pt-5">
              {!questionSent ? (
                <div>
                  <label htmlFor="ask-cc-input" className="block text-sm font-semibold text-ink">
                    Ask CC anything about this week&apos;s roles
                  </label>
                  <textarea
                    id="ask-cc-input"
                    rows={3}
                    value={question}
                    onChange={(e) => {
                      setQuestion(e.target.value)
                      if (questionError) setQuestionError('')
                    }}
                    placeholder="Example: Should I apply to this role if they ask for 2 years of SQL?"
                    className="mt-2 w-full rounded-lg border border-border bg-page px-3.5 py-2.5 text-sm text-ink placeholder:text-placeholder focus:border-ink focus:outline-none"
                  />
                  {questionError ? (
                    <p role="alert" className="mt-2 text-xs font-medium text-ink">
                      {questionError}
                    </p>
                  ) : null}
                  <button
                    type="button"
                    onClick={handleSendQuestion}
                    className="mt-3 inline-flex min-h-10 items-center justify-center rounded-lg bg-black px-5 text-xs font-bold text-white hover:bg-coral hover:text-black"
                  >
                    Send to CC →
                  </button>
                </div>
              ) : (
                <div className="flex items-start gap-3 rounded-lg bg-paper p-4">
                  <Mascot className="h-10 w-10 shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-ink">CC got your question</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      Bring this exact role to Wednesday teardown in <span className="font-mono text-ink">{trackMeta.slackChannel}</span> on dearCC Slack for live mentor input.
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </section>

        {/* 36px category break: Wednesday Slack Teardown */}
        <section className="mt-9 rounded-xl border border-border bg-paper p-6">
          <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-muted">
            Community ritual · Every Wednesday
          </p>
          <h2 className="mt-1 text-lg font-bold text-ink">
            Bring one listing to Wednesday teardown in {trackMeta.slackChannel}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            Share one role from your Fresh-48 brief and get direct resume, outreach, and interview-prep feedback from dearCC mentors and peers.
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <a
              href={`${DEARCC_URL}/`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-black px-5 text-sm font-bold text-white no-underline hover:bg-coral hover:text-black"
            >
              Join dearCC Slack →
            </a>
            <Link
              to={`/build?track=${trackId}`}
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-page px-4 text-sm font-semibold text-ink no-underline hover:border-ink"
            >
              Build a weekend project
            </Link>
          </div>
        </section>
      </div>
    </div>
  )
}
