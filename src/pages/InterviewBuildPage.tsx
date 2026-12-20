import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { DocumentMeta } from '../components/DocumentMeta'
import { Mascot } from '../components/Mascot'
import {
  DEARCC_SPOTLIGHT_TRACKS,
  getTrackMeta,
  type DearccTrackId,
} from '../lib/dearccTracks'
import { DEARCC_URL } from '../lib/dearccProfile'

export function InterviewBuildPage() {
  const [params, setParams] = useSearchParams()
  const trackId = getTrackMeta(params.get('track')).id
  const trackMeta = getTrackMeta(trackId)
  const initialBriefId = params.get('brief') || trackMeta.briefs[0].id
  const selectedBrief =
    trackMeta.briefs.find((b) => b.id === initialBriefId) || trackMeta.briefs[0]

  const [doneDeliverables, setDoneDeliverables] = useState<Record<string, boolean>>({})
  const [copiedPrompt, setCopiedPrompt] = useState(false)
  const [artifactLink, setArtifactLink] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [confirmed, setConfirmed] = useState(false)

  const completedCount = selectedBrief.deliverables.filter((d) => doneDeliverables[d]).length
  const progressPct = Math.round(
    (confirmed ? 1 : (completedCount + 1) / (selectedBrief.deliverables.length + 1)) * 100,
  )

  function selectTrack(next: DearccTrackId) {
    const meta = getTrackMeta(next)
    setParams({ track: meta.id, brief: meta.briefs[0].id })
    setConfirmed(false)
    setSubmitError('')
  }

  function selectBrief(briefId: string) {
    setParams({ track: trackMeta.id, brief: briefId })
    setConfirmed(false)
    setSubmitError('')
  }

  async function copyPromptPack() {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(selectedBrief.promptPack)
      setCopiedPrompt(true)
      setTimeout(() => setCopiedPrompt(false), 2000)
    }
  }

  function handleMarkReady() {
    if (completedCount === 0 && !artifactLink.trim()) {
      setSubmitError('Check off at least one deliverable or paste your draft link so we can prepare your mentor review note.')
      return
    }
    setSubmitError('')
    setConfirmed(true)
  }

  return (
    <div className="bg-page text-ink">
      <DocumentMeta
        title="Weekend interview build briefs | dearCC"
        description="Scoped weekend projects grounded in live job descriptions, paired with a 4-minute interview walkthrough script."
      />

      {/* 3px coral progress bar on hairline track */}
      <div className="h-[3px] w-full bg-border print:hidden" aria-hidden="true">
        <div
          className="h-full bg-coral transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="text-center print:text-left">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
            dearCC | Build
          </p>
          <h1 className="mt-2 text-[27px] font-bold tracking-tight text-ink">
            Ship one weekend artifact interviewers actually ask about
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Each brief is scoped from live {trackMeta.label.toLowerCase()} job descriptions so you can walk into screens with real proof and a 4-minute script.
          </p>
        </div>

        {/* Track selector tabs */}
        <div
          role="tablist"
          aria-label="Choose a spotlight track"
          className="mt-8 flex flex-wrap justify-center gap-2 print:hidden"
        >
          {DEARCC_SPOTLIGHT_TRACKS.map((track) => {
            const active = track.id === trackMeta.id
            return (
              <button
                key={track.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectTrack(track.id)}
                className={`inline-flex min-h-10 items-center gap-2 rounded-lg border px-4 text-sm font-semibold transition-colors ${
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

        {/* 3 scoped briefs where the option title carries the whole choice */}
        <div className="mt-8 grid gap-3 sm:grid-cols-3 print:hidden">
          {trackMeta.briefs.map((brief) => {
            const isSelected = brief.id === selectedBrief.id
            return (
              <button
                key={brief.id}
                type="button"
                onClick={() => selectBrief(brief.id)}
                className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-colors ${
                  isSelected
                    ? 'border-ink bg-paper'
                    : 'border-border bg-card hover:border-ink'
                }`}
              >
                <div>
                  <p className="text-sm font-bold leading-snug text-ink">{brief.title}</p>
                  <p className="mt-2 text-xs leading-relaxed text-muted">{brief.summary}</p>
                </div>
                <p className="mt-4 font-mono text-xs text-ink">{brief.hours}</p>
              </button>
            )
          })}
        </div>

        {/* Active brief workspace */}
        <section className="mt-9 rounded-xl border border-border bg-card p-6">
          <div className="flex flex-col justify-between gap-3 border-b border-border pb-5 sm:flex-row sm:items-start">
            <div>
              <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-muted">
                {trackMeta.label} · {selectedBrief.hours}
              </p>
              <h2 className="mt-1 text-xl font-bold text-ink">{selectedBrief.title}</h2>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">
                {selectedBrief.summary}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {selectedBrief.tools.map((tool) => (
                <span
                  key={tool}
                  className="rounded-md bg-paper px-2.5 py-1 text-xs font-medium text-ink"
                >
                  {tool}
                </span>
              ))}
            </div>
          </div>

          {/* Deliverables checklist */}
          <div className="mt-6">
            <h3 className="text-sm font-bold text-ink">Deliverables checklist</h3>
            <ul className="mt-3 space-y-2.5">
              {selectedBrief.deliverables.map((item) => (
                <li key={item}>
                  <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-paper p-3 text-sm text-ink hover:border-ink">
                    <input
                      type="checkbox"
                      checked={Boolean(doneDeliverables[item])}
                      onChange={() =>
                        setDoneDeliverables((prev) => ({ ...prev, [item]: !prev[item] }))
                      }
                      className="mt-0.5 h-4 w-4 accent-black"
                    />
                    <span>{item}</span>
                  </label>
                </li>
              ))}
            </ul>
          </div>

          {/* Prompt pack + free dearCC AI credits */}
          <div className="mt-9 rounded-lg border border-border bg-paper p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-ink">AI critique prompt pack</h3>
              <div className="flex items-center gap-3 print:hidden">
                <button
                  type="button"
                  onClick={() => void copyPromptPack()}
                  className="text-xs font-semibold text-ink underline underline-offset-2 hover:text-coral"
                >
                  {copiedPrompt ? 'Copied prompt' : 'Copy prompt'}
                </button>
                <a
                  href={`${DEARCC_URL}/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-ink underline underline-offset-2 hover:text-coral"
                >
                  Claim free dearCC AI credits →
                </a>
              </div>
            </div>
            <p className="mt-2 font-mono text-xs leading-relaxed text-ink">
              {selectedBrief.promptPack}
            </p>
          </div>

          {/* 4-minute interview walkthrough script */}
          <div className="mt-9">
            <h3 className="text-sm font-bold text-ink">4-minute interview walkthrough script</h3>
            <p className="mt-1 text-xs text-muted">
              Practice saying these four beats out loud before your hiring manager screen.
            </p>
            <ol className="mt-3 divide-y divide-border rounded-lg border border-border">
              {selectedBrief.walkthroughScript.map((beat) => (
                <li key={beat.minute} className="flex flex-col gap-1 p-3.5 sm:flex-row sm:gap-4">
                  <span className="w-28 shrink-0 font-mono text-xs font-semibold text-ink">
                    {beat.minute}
                  </span>
                  <span className="text-sm leading-relaxed text-muted">{beat.prompt}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Submit for mentor feedback or private PDF */}
          <div className="mt-9 border-t border-border pt-6 print:hidden">
            {!confirmed ? (
              <div>
                <label htmlFor="artifact-link" className="block text-sm font-semibold text-ink">
                  Paste your repo, doc, or Loom draft link (optional)
                </label>
                <input
                  id="artifact-link"
                  type="url"
                  value={artifactLink}
                  onChange={(e) => {
                    setArtifactLink(e.target.value)
                    if (submitError) setSubmitError('')
                  }}
                  placeholder="https://github.com/you/project or https://loom.com/..."
                  className="mt-2 w-full rounded-lg border border-border bg-page px-3.5 py-2.5 text-sm text-ink placeholder:text-placeholder focus:border-ink focus:outline-none"
                />
                {submitError ? (
                  <p role="alert" className="mt-3 text-sm font-medium text-ink">
                    {submitError}
                  </p>
                ) : null}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => typeof window !== 'undefined' && window.print()}
                    className="inline-flex min-h-11 items-center rounded-lg border border-border bg-page px-4 text-sm font-semibold text-ink hover:border-ink"
                  >
                    Save brief as private PDF
                  </button>
                  <button
                    type="button"
                    onClick={handleMarkReady}
                    className="inline-flex min-h-11 items-center justify-center rounded-lg bg-black px-6 text-sm font-bold text-white hover:bg-coral hover:text-black"
                  >
                    Prepare for {trackMeta.slackChannel} feedback →
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-4 rounded-xl border border-border bg-paper p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3.5">
                  <Mascot className="h-11 w-11 shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-ink">Ready for mentor feedback</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      Drop your walkthrough in <span className="font-mono text-ink">{trackMeta.slackChannel}</span> on dearCC Slack for a 5-minute critique from industry mentors.
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <a
                    href={`${DEARCC_URL}/`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center justify-center rounded-lg bg-black px-5 text-sm font-bold text-white no-underline hover:bg-coral hover:text-black"
                  >
                    Open dearCC Slack →
                  </a>
                  <Link
                    to={`/plan?track=${trackMeta.id}`}
                    className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-page px-4 text-sm font-semibold text-ink no-underline hover:border-ink"
                  >
                    Back to Game Plan
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
