import { Link } from 'react-router-dom'
import { DocumentMeta } from '../components/DocumentMeta'
import { useData } from '../data/DataContext'

const directories = {
  majors: { title: 'Browse majors', description: 'Explore career paths, salaries and projected job openings by college major.' },
  occupations: { title: 'Browse occupations', description: 'Compare employment and wages by state for each occupation in Field Report.' },
}

export function DirectoryPage({ kind }: { kind: keyof typeof directories }) {
  const { majors, occupations, loading } = useData()
  const { title, description } = directories[kind]
  const entries = kind === 'majors'
    ? majors.map(m => ({ group: m.category, name: m.name, path: '/results/' + m.cip }))
    : occupations.map(o => ({ group: o.title[0].toUpperCase(), name: o.title, path: '/map/' + o.soc }))
  const groups = new Map<string, typeof entries>()
  for (const entry of entries) {
    const group = groups.get(entry.group)
    if (group) group.push(entry)
    else groups.set(entry.group, [entry])
  }
  const headings = [...groups.keys()].sort((a, b) => a.localeCompare(b))
  return (
    <article className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <DocumentMeta title={title} description={description} />
      <h1 className="text-4xl font-bold tracking-tight">{title}</h1>
      <p className="mt-3 text-muted">{description}</p>
      {loading && <p>Loading directory…</p>}
      <nav aria-label="Jump to a group" className="my-8 flex flex-wrap gap-x-4 gap-y-2">
        {headings.map((name, i) => <a key={name} href={'#group-' + i} className="underline">{name}</a>)}
      </nav>
      {headings.map((name, i) => (
        <section key={name} id={'group-' + i} className="scroll-mt-20 border-t border-border py-6">
          <h2 className="mb-3 text-2xl font-semibold">{name}</h2>
          <ul className="grid gap-x-6 gap-y-2 md:grid-cols-2">
            {groups.get(name)!.sort((a, b) => a.name.localeCompare(b.name)).map(entry =>
              <li key={entry.path}><Link className="underline" to={entry.path}>{entry.name}</Link></li>)}
          </ul>
        </section>
      ))}
    </article>
  )
}
