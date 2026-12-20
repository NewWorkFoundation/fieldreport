import { Link, useParams } from 'react-router-dom'
import { DocumentMeta } from '../components/DocumentMeta'
import { LiveOpeningsDrawer } from '../components/LiveOpeningsDrawer'
import { DEARCC_SPOTLIGHT_TRACKS, getTrackMeta } from '../lib/dearccTracks'

export function TrackDetailPage() {
  const { trackId = 'marketing' } = useParams()
  const track = getTrackMeta(trackId)

  return (
    <div className="bg-page text-ink">
      <DocumentMeta
        title={`${track.label} field report and live openings | dearCC`}
        description={`Early-career hiring reality, AI interview workflows, and fresh direct openings for ${track.label}.`}
      />

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
        <Link
          to="/"
          className="inline-flex min-h-10 items-center text-sm text-muted no-underline hover:text-ink"
        >
          ← Back to Field Report
        </Link>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
              dearCC spotlight track · SOC {track.primarySoc}
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              {track.label}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
              {track.doorNote}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-paper px-5 py-3.5 text-left sm:text-right">
            <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-muted">
              Entry pay band
            </p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-ink">
              {track.entryPayBand}
            </p>
          </div>
        </div>

        {/* Switch between all 4 spotlight tracks */}
        <div className="mt-5 flex flex-wrap gap-2">
          {DEARCC_SPOTLIGHT_TRACKS.map((item) => {
            const active = item.id === track.id
            return (
              <Link
                key={item.id}
                to={`/tracks/${item.id}`}
                className={`inline-flex min-h-9 items-center gap-2 rounded-lg border px-3.5 text-xs font-semibold no-underline ${
                  active
                    ? 'border-ink bg-ink text-page'
                    : 'border-border bg-card text-ink hover:border-ink'
                }`}
              >
                {active ? <span className="h-2 w-2 rounded-full bg-coral" aria-hidden="true" /> : null}
                {item.shortLabel}
              </Link>
            )
          })}
        </div>

        <LiveOpeningsDrawer
          trackId={track.id}
          socCode={track.primarySoc}
          heading={`Live ${track.label.toLowerCase()} openings`}
        />

        <div className="mt-9 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-5">
            <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-muted">
              Weekend proof of work
            </p>
            <h2 className="mt-1 text-lg font-bold text-ink">{track.briefs[0].title}</h2>
            <p className="mt-1.5 text-sm text-muted">{track.briefs[0].summary}</p>
            <Link
              to={`/build?track=${track.id}`}
              className="mt-4 inline-flex min-h-10 items-center justify-center rounded-lg bg-black px-4 text-xs font-bold text-white no-underline hover:bg-coral hover:text-black"
            >
              See all 3 weekend briefs →
            </Link>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-muted">
              Weekly Fresh-48 queue
            </p>
            <h2 className="mt-1 text-lg font-bold text-ink">
              Join {track.slackChannel} and get 5 fresh roles weekly
            </h2>
            <p className="mt-1.5 text-sm text-muted">
              Tune your queue in one tap and bring one listing to Wednesday teardown in dearCC Slack.
            </p>
            <Link
              to={`/brief?track=${track.id}`}
              className="mt-4 inline-flex min-h-10 items-center justify-center rounded-lg border border-border bg-page px-4 text-xs font-semibold text-ink no-underline hover:border-ink"
            >
              Preview weekly Fresh-48 brief →
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
