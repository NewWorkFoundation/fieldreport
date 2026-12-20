import { Link } from 'react-router-dom'
import { MajorSearch } from '../components/MajorSearch'
import { DocumentMeta } from '../components/DocumentMeta'
import { Mascot } from '../components/Mascot'
import { FieldReportEntryGraphic } from '../components/FieldReportEntryGraphic'
import { DEARCC_SPOTLIGHT_TRACKS } from '../lib/dearccTracks'
import { useAppPaths } from '../lib/useAppPaths'
import { useTheme } from '../lib/theme'
import { useData } from '../data/DataContext'

export function HomePage() {
  const { majors, occupations, loading, error } = useData()
  const { resultsBase } = useAppPaths()
  const { isDark } = useTheme()

  return (
    <div className="flex flex-col items-center justify-start pt-16 sm:pt-24 pb-20 px-4">
      <DocumentMeta description="BLS salary data, projected annual openings, and AI-exposure scores for every U.S. degree." />
      <div className="text-center max-w-2xl mx-auto w-full">
        <Mascot className="mx-auto mb-6 h-12 w-12 sm:h-14 sm:w-14" />
        <h1 className="font-sans text-4xl sm:text-5xl lg:text-[3.25rem] font-bold tracking-tight text-ink text-balance leading-[1.1]">
          What&apos;s your degree worth?
        </h1>
        <p className="mt-4 text-base sm:text-lg text-muted leading-relaxed text-pretty max-w-xl mx-auto">
          Explore both traditional and adjacent jobs for your degree. Compare salary data, hiring
          volume, and which paths are growing.
        </p>

        <div className="flex justify-center mt-8">
          {loading ? (
            <p className="text-muted">Loading data...</p>
          ) : error ? (
            <p className="text-negative">{error}</p>
          ) : (
            <MajorSearch
              majors={majors}
              size="lg"
              resultsBase={resultsBase}
              placeholder="Search your degree"
              noMatchNoun="degrees"
              tone={isDark ? 'dark' : 'light'}
            />
          )}
        </div>

        <nav aria-label="Browse reports" className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
          <Link to="/majors" className="underline">Browse majors</Link>
          <Link to="/occupations" className="underline">Browse occupations</Link>
        </nav>

        <div className="mt-12 flex items-center justify-center gap-6 sm:gap-12 text-center">
          <div>
            <div className="text-2xl sm:text-3xl font-bold text-ink font-mono tabular-nums">
              {loading ? '…' : occupations.length.toLocaleString('en-US')}
            </div>
            <div className="text-xs text-muted mt-1">Occupations</div>
          </div>
          <div className="h-8 w-px bg-border" />
          <div>
            <div className="text-2xl sm:text-3xl font-bold text-ink font-mono tabular-nums">
              {loading ? '…' : majors.length.toLocaleString('en-US')}
            </div>
            <div className="text-xs text-muted mt-1">Degrees</div>
          </div>
          <div className="h-8 w-px bg-border" />
          <div>
            <div className="text-2xl sm:text-3xl font-bold text-ink font-mono tabular-nums">
              50
            </div>
            <div className="text-xs text-muted mt-1">States + DC</div>
          </div>
        </div>

        <blockquote className="mt-12 max-w-lg mx-auto">
          <p className="text-base sm:text-lg text-ink leading-relaxed text-pretty">
            “I had no idea my sociology degree maps to over thirty occupations.”
          </p>
          <footer className="mt-4">
            <cite className="not-italic">
              <span className="block text-sm font-medium text-ink">Samantha Wen</span>
              <span className="block text-sm text-muted">
                Berkeley ’23 and New Work Foundation co-founder
              </span>
            </cite>
          </footer>
        </blockquote>
      </div>

      <div className="mt-14 w-full max-w-4xl">
        <FieldReportEntryGraphic />
      </div>

      {/* 36px category break: dearCC AI-era spotlight tracks & tools */}
      <section
        aria-label="Explore dearCC tracks and tools"
        className="mt-9 w-full max-w-4xl border-t border-border pt-9"
      >
        <div className="text-center">
          <p className="text-[11.5px] font-medium uppercase tracking-[0.08em] text-muted">
            Live openings and AI-era tracks
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-ink">
            Start from a spotlight track
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-muted">
            Fresh 48-hour direct openings, realistic AI interview workflows, and scoped weekend projects across dearCC&apos;s core tracks.
          </p>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {DEARCC_SPOTLIGHT_TRACKS.map((track) => (
            <Link
              key={track.id}
              to={`/tracks/${track.id}`}
              className="flex flex-col justify-between rounded-xl border border-border bg-card p-4 no-underline transition-colors hover:border-ink"
            >
              <div>
                <p className="text-sm font-bold text-ink">{track.label}</p>
                <p className="mt-1 font-mono text-xs text-muted tabular-nums">
                  {track.entryPayBand}
                </p>
              </div>
              <span className="mt-4 text-xs font-semibold text-ink">
                See live openings →
              </span>
            </Link>
          ))}
        </div>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/plan"
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-black px-5 text-sm font-bold text-white no-underline hover:bg-coral hover:text-black"
          >
            Build my game plan →
          </Link>
          <Link
            to="/build"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-4 text-sm font-semibold text-ink no-underline hover:border-ink"
          >
            Weekend build briefs
          </Link>
          <Link
            to="/brief"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-4 text-sm font-semibold text-ink no-underline hover:border-ink"
          >
            Weekly Fresh-48 brief
          </Link>
          <Link
            to="/embed/campus"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-4 text-sm font-semibold text-ink no-underline hover:border-ink"
          >
            Campus internships board
          </Link>
        </div>
      </section>
    </div>
  )
}
