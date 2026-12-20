import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { DocumentMeta } from '../components/DocumentMeta'
import { Mascot } from '../components/Mascot'
import {
  DEARCC_SPOTLIGHT_TRACKS,
  formatOpeningPay,
  getTrackMeta,
  postSearchDiagnostic,
  type DearccTrackId,
  type DiagnosticResponse,
} from '../lib/dearccTracks'
import { DEARCC_URL } from '../lib/dearccProfile'

const GAMEPLAN_EXTERNAL_URL = (
  (import.meta.env.VITE_GAMEPLAN_URL as string | undefined) ?? 'https://gameplan.dearcc.org'
).replace(/\/+$/, '')

const STEPS = [
  { id: 1, label: '1. Direction' },
  { id: 2, label: '2. Search check' },
  { id: 3, label: '3. AI bar' },
  { id: 4, label: '4. Your plan' },
] as const

export function GamePlanFlowPage() {
  const [params] = useSearchParams()
  const initialTrack = (params.get('track') as DearccTrackId | null) || 'marketing'
  const initialDirection = params.get('direction') || ''

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)
  const [direction, setDirection] = useState(initialDirection)
  const [selectedTrack, setSelectedTrack] = useState<DearccTrackId>(getTrackMeta(initialTrack).id)
  const [showQuiz, setShowQuiz] = useState(false)
  const [city, setCity] = useState(params.get('city') || '')
  const [remoteOk, setRemoteOk] = useState(true)
  const [recentApplications, setRecentApplications] = useState('')
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)
  const [diagnostic, setDiagnostic] = useState<DiagnosticResponse | null>(null)
  const [checkedWorkflows, setCheckedWorkflows] = useState<Record<string, boolean>>({})

  const trackMeta = getTrackMeta(diagnostic?.inferredTrack || selectedTrack)

  async function handleRunDiagnostic() {
    const cleanDirection = direction.trim() || `${trackMeta.label} roles`
    if (!direction.trim() && !showQuiz) {
      setFormError('Tell us a direction, track, or example company first, or pick one in the quick quiz below.')
      return
    }
    setFormError('')
    setLoading(true)
    try {
      const result = await postSearchDiagnostic({
        direction: cleanDirection,
        city: city.trim(),
        remoteOk,
        recentApplications,
      })
      setDiagnostic(result)
      setSelectedTrack(getTrackMeta(result.inferredTrack).id)
      setStep(2)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not run your search check. Try again.')
    } finally {
      setLoading(false)
    }
  }

  function handlePickQuizTrack(id: DearccTrackId) {
    const meta = getTrackMeta(id)
    setSelectedTrack(meta.id)
    setDirection(`${meta.label} early-career roles`)
    setFormError('')
    setShowQuiz(false)
  }

  function toggleWorkflow(item: string) {
    setCheckedWorkflows((prev) => ({ ...prev, [item]: !prev[item] }))
  }

  function handlePrintPrivatePdf() {
    if (typeof window !== 'undefined') {
      window.print()
    }
  }

  const checkedCount = trackMeta.aiWorkflows.filter((w) => checkedWorkflows[w]).length

  return (
    <div className="bg-page text-ink">
      <DocumentMeta
        title="Build your game plan | dearCC"
        description="Run a 2-minute search check, see the AI interview bar for your direction, and save a private PDF plan."
      />

      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-12">
        {/* Product context line */}
        <div className="text-center print:text-left">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
            dearCC | Game Plan
          </p>
          <h1 className="mt-2 text-[27px] font-bold tracking-tight text-ink">
            {step === 1 && 'Pick a direction, not one job title'}
            {step === 2 && 'Your search check'}
            {step === 3 && 'The AI bar hiring managers expect'}
            {step === 4 && 'Your weekly game plan'}
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-muted">
            {step === 1 && 'Target a realistic direction so every week stays focused on fresh openings and interview-ready proof.'}
            {step === 2 && 'Here is what our verified 4.3M-listing audit says about where new grad searches stall.'}
            {step === 3 && 'Senior roles mention AI tools 6.5x more often than entry postings. Check what you can already explain in an interview.'}
            {step === 4 && 'Private to you. Print or save as a PDF anytime with zero public share card.'}
          </p>
        </div>

        {/* Full-width 4-step stepper: ink past, coral current disc, gray future */}
        <nav
          aria-label="Game plan steps"
          className="mt-8 grid grid-cols-4 gap-2 border-b border-border pb-4 print:hidden"
        >
          {STEPS.map((item) => {
            const isCurrent = step === item.id
            const isPast = step > item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 1 || diagnostic) {
                    setStep(item.id)
                  } else {
                    setFormError('Complete Step 1 first so we can generate your search check.')
                  }
                }}
                className="flex flex-col items-center gap-1.5 text-center"
              >
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                    isCurrent
                      ? 'bg-coral text-black'
                      : isPast
                        ? 'bg-ink text-page'
                        : 'bg-paper text-muted'
                  }`}
                >
                  {item.id}
                </span>
                <span
                  className={`text-[11.5px] font-medium ${
                    isCurrent || isPast ? 'text-ink' : 'text-muted'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            )
          })}
        </nav>

        {/* STEP 1: Direction */}
        {step === 1 ? (
          <section className="mt-8 rounded-xl border border-border bg-card p-6">
            <label htmlFor="direction-input" className="block text-sm font-semibold text-ink">
              What direction are you exploring?
            </label>
            <input
              id="direction-input"
              type="text"
              value={direction}
              onChange={(e) => {
                setDirection(e.target.value)
                if (formError) setFormError('')
              }}
              placeholder="Marketing roles, companies like HubSpot"
              className="mt-2 w-full rounded-lg border border-border bg-page px-3.5 py-2.5 text-sm text-ink placeholder:text-placeholder focus:border-ink focus:outline-none"
            />

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowQuiz((v) => !v)}
                className="text-xs font-medium text-ink underline underline-offset-2 hover:text-coral"
              >
                {showQuiz ? 'Hide quick quiz' : 'Not sure? Take a quick quiz'}
              </button>
              <span className="text-xs text-muted">
                Focus tracks: Marketing, Accounting, Software eng, Forward deployed
              </span>
            </div>

            {showQuiz ? (
              <div className="mt-4 grid gap-2.5 rounded-lg border border-border bg-paper p-4 sm:grid-cols-2">
                {DEARCC_SPOTLIGHT_TRACKS.map((track) => (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => handlePickQuizTrack(track.id)}
                    className={`rounded-lg border p-3 text-left transition-colors ${
                      selectedTrack === track.id
                        ? 'border-ink bg-page'
                        : 'border-border bg-card hover:border-ink'
                    }`}
                  >
                    <p className="text-sm font-bold text-ink">{track.label}</p>
                    <p className="mt-1 text-xs text-muted">{track.entryPayBand} · {track.slackChannel}</p>
                  </button>
                ))}
              </div>
            ) : null}

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="city-input" className="block text-sm font-semibold text-ink">
                  City or ZIP (optional)
                </label>
                <input
                  id="city-input"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Raleigh, Omaha, San Juan, or 02116"
                  className="mt-2 w-full rounded-lg border border-border bg-page px-3.5 py-2.5 text-sm text-ink placeholder:text-placeholder focus:border-ink focus:outline-none"
                />
              </div>

              <div className="flex items-end pb-2">
                <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={remoteOk}
                    onChange={(e) => setRemoteOk(e.target.checked)}
                    className="h-4 w-4 accent-black"
                  />
                  Include US remote-eligible roles
                </label>
              </div>
            </div>

            <div className="mt-6">
              <label htmlFor="recent-apps" className="block text-sm font-semibold text-ink">
                Paste 2 to 5 recent roles or companies you applied to (optional)
              </label>
              <textarea
                id="recent-apps"
                rows={3}
                value={recentApplications}
                onChange={(e) => setRecentApplications(e.target.value)}
                placeholder={'Example:\nMarketing Associate at Google\nGrowth Coordinator at HubSpot'}
                className="mt-2 w-full rounded-lg border border-border bg-page px-3.5 py-2.5 text-sm text-ink placeholder:text-placeholder focus:border-ink focus:outline-none"
              />
            </div>

            {formError ? (
              <p role="alert" className="mt-4 text-sm font-medium text-ink">
                {formError}
              </p>
            ) : null}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <Link
                to="/"
                className="text-sm font-medium text-muted underline underline-offset-2 hover:text-ink"
              >
                ← Back to Field Report
              </Link>
              <button
                type="button"
                onClick={() => void handleRunDiagnostic()}
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-black px-6 text-sm font-bold text-white hover:bg-coral hover:text-black"
              >
                {loading ? 'Checking market data...' : 'Run my search check →'}
              </button>
            </div>
          </section>
        ) : null}

        {/* STEP 2: Search Diagnostic (CC appears once at this reveal moment) */}
        {step === 2 && diagnostic ? (
          <section className="mt-8 space-y-6">
            <div className="flex items-start gap-4 rounded-xl border border-border bg-paper p-5">
              <Mascot className="h-11 w-11 shrink-0" />
              <div>
                <p className="text-sm font-bold text-ink">
                  Here is what stands out for {diagnostic.direction}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  Location anchor: <span className="font-medium text-ink">{diagnostic.city}</span>
                  {diagnostic.remoteOk ? ' + US remote' : ''}. Track focus:{' '}
                  <span className="font-medium text-ink">{trackMeta.label}</span>.
                </p>
              </div>
            </div>

            <div className="grid gap-4">
              {diagnostic.findings.map((finding) => (
                <article
                  key={finding.id}
                  className="rounded-xl border border-border bg-card p-5"
                >
                  <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                    <h2 className="text-base font-bold text-ink">{finding.headline}</h2>
                    <span className="shrink-0 rounded-md bg-paper px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-ink">
                      {finding.metric}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{finding.detail}</p>
                  <p className="mt-3 text-xs font-semibold text-ink">
                    Next move: {finding.action}
                  </p>
                </article>
              ))}
            </div>

            <div className="mt-9 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex min-h-11 items-center rounded-lg border border-border bg-page px-4 text-sm font-medium text-ink hover:border-ink"
              >
                ← Edit direction
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-black px-6 text-sm font-bold text-white hover:bg-coral hover:text-black"
              >
                See the AI interview bar →
              </button>
            </div>
          </section>
        ) : null}

        {/* STEP 3: The AI Bar */}
        {step === 3 && diagnostic ? (
          <section className="mt-8 space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-card p-5">
                <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-muted">
                  Entry-level job descriptions
                </p>
                <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-ink">
                  {diagnostic.snapshot.aiMentionEntryPct}%
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  mention AI ({diagnostic.snapshot.aiAppliedToolEntryPct}% name specific tools like Claude, ChatGPT, or Cursor).
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card p-5">
                <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-muted">
                  Senior job descriptions
                </p>
                <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-ink">
                  {diagnostic.snapshot.aiMentionSeniorPct}%
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  mention AI ({diagnostic.snapshot.aiAppliedToolSeniorPct}% name applied tools). Interviews test for the senior bar.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-ink">
                  5 workflows showing up in {trackMeta.label} screens
                </h2>
                <span className="font-mono text-xs text-muted tabular-nums">
                  {checkedCount} / {trackMeta.aiWorkflows.length} ready
                </span>
              </div>
              <p className="mt-1 text-xs text-muted">
                Check the workflows you can already walk a hiring manager through in 4 minutes.
              </p>

              <ul className="mt-4 space-y-2.5">
                {trackMeta.aiWorkflows.map((workflow) => {
                  const checked = Boolean(checkedWorkflows[workflow])
                  return (
                    <li key={workflow}>
                      <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-paper p-3 text-sm text-ink hover:border-ink">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleWorkflow(workflow)}
                          className="mt-0.5 h-4 w-4 accent-black"
                        />
                        <span>{workflow}</span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            </div>

            <div className="mt-9 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex min-h-11 items-center rounded-lg border border-border bg-page px-4 text-sm font-medium text-ink hover:border-ink"
              >
                ← Back to search check
              </button>
              <button
                type="button"
                onClick={() => setStep(4)}
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-black px-6 text-sm font-bold text-white hover:bg-coral hover:text-black"
              >
                Build my weekly plan →
              </button>
            </div>
          </section>
        ) : null}

        {/* STEP 4: Private Game Plan (36px category breaks, private PDF, zero share card) */}
        {step === 4 && diagnostic ? (
          <section className="mt-8">
            <div className="rounded-xl border border-border bg-card p-6">
              <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-muted">
                Your focus direction
              </p>
              <h2 className="mt-1 text-xl font-bold text-ink">{diagnostic.direction}</h2>
              <p className="mt-1.5 text-sm text-muted">
                Track: {trackMeta.label} ({trackMeta.entryPayBand}) · Anchor: {diagnostic.city}
                {diagnostic.remoteOk ? ' + US remote' : ''} · Workflows ready: {checkedCount} of {trackMeta.aiWorkflows.length}
              </p>

              <div className="mt-5 flex flex-wrap gap-2.5 print:hidden">
                <button
                  type="button"
                  onClick={handlePrintPrivatePdf}
                  className="inline-flex min-h-11 items-center justify-center rounded-lg bg-black px-5 text-sm font-bold text-white hover:bg-coral hover:text-black"
                >
                  Download private PDF
                </button>
                <a
                  href={`${GAMEPLAN_EXTERNAL_URL}/?roles=${encodeURIComponent(trackMeta.label)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-page px-4 text-sm font-semibold text-ink no-underline hover:border-ink"
                >
                  Continue in dearCC Game Plan →
                </a>
              </div>
            </div>

            {/* Category 1 (36px break): First 5 Fresh-48 roles */}
            <div className="mt-9 rounded-xl border border-border bg-card p-6">
              <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-muted">
                Step 1 this week
              </p>
              <h3 className="mt-1 text-lg font-bold text-ink">
                First {diagnostic.recommendedOpenings.length} fresh direct openings
              </h3>
              <ul className="mt-4 divide-y divide-border border-t border-border">
                {diagnostic.recommendedOpenings.map((opening) => {
                  const pay = formatOpeningPay(opening)
                  const loc = [opening.city, opening.state].filter(Boolean).join(', ') || 'Remote (US)'
                  return (
                    <li
                      key={opening.id}
                      className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="text-sm font-bold text-ink">
                          {opening.title} · {opening.company}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">
                          {loc} · <span className="font-mono text-ink">{pay.text}</span>
                        </p>
                      </div>
                      {opening.applyUrl ? (
                        <a
                          href={opening.applyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-semibold text-ink underline underline-offset-2 hover:text-coral print:hidden"
                        >
                          Apply on company site →
                        </a>
                      ) : null}
                    </li>
                  )
                })}
              </ul>
            </div>

            {/* Category 2 (36px break): Weekend Proof-of-Work Build */}
            <div className="mt-9 rounded-xl border border-border bg-card p-6">
              <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-muted">
                Step 2 this weekend
              </p>
              <h3 className="mt-1 text-lg font-bold text-ink">
                {trackMeta.briefs[0].title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {trackMeta.briefs[0].summary} ({trackMeta.briefs[0].hours} with free dearCC AI credits).
              </p>
              <div className="mt-4 print:hidden">
                <Link
                  to={`/build?track=${trackMeta.id}&brief=${trackMeta.briefs[0].id}`}
                  className="inline-flex min-h-11 items-center justify-center rounded-lg bg-black px-5 text-sm font-bold text-white no-underline hover:bg-coral hover:text-black"
                >
                  Open weekend brief and 4-min script →
                </Link>
              </div>
            </div>

            {/* Category 3 (36px break): Crew + Weekly Fresh-48 Brief */}
            <div className="mt-9 rounded-xl border border-border bg-paper p-6 print:hidden">
              <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-muted">
                Step 3 every week
              </p>
              <h3 className="mt-1 text-lg font-bold text-ink">
                Stay on fresh roles with {trackMeta.slackChannel}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Get 5 net-new Fresh-48 roles every week and bring one application to Wednesday teardown in dearCC Slack.
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <Link
                  to={`/brief?track=${trackMeta.id}`}
                  className="inline-flex min-h-11 items-center justify-center rounded-lg bg-black px-5 text-sm font-bold text-white no-underline hover:bg-coral hover:text-black"
                >
                  Preview my Fresh-48 brief →
                </Link>
                <a
                  href={`${DEARCC_URL}/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-page px-4 text-sm font-semibold text-ink no-underline hover:border-ink"
                >
                  Join dearCC Slack
                </a>
              </div>
            </div>

            <div className="mt-9 flex justify-between print:hidden">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex min-h-11 items-center rounded-lg border border-border bg-page px-4 text-sm font-medium text-ink hover:border-ink"
              >
                ← Edit AI bar checklist
              </button>
              <p className="self-center text-xs text-muted">
                Private document. Never shared publicly.
              </p>
            </div>
          </section>
        ) : null}
      </div>
    </div>
  )
}
