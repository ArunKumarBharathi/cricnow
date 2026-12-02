import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getSeries } from '../api/cricket.js'
import { useCricket } from '../hooks/useCricket.js'
import { Empty, ErrorState, Notice, SkeletonRows } from '../components/States.jsx'
import { filterBy, formatLabel } from '../utils/format.js'
import './SeriesList.css'

/**
 * Series browsing. The old app grouped series by a `type` field the provider
 * no longer returns, so the format tabs are derived from each series' own
 * per-format match counts instead.
 */
const TABS = [
  { key: 'all', label: 'All' },
  { key: 'test', label: 'Test' },
  { key: 'odi', label: 'ODI' },
  { key: 't20', label: 'T20' },
]

export default function SeriesList() {
  const { data, loading, error, warning, reload } = useCricket(getSeries)
  const [tab, setTab] = useState('all')
  const [term, setTerm] = useState('')

  const shown = useMemo(() => {
    const list = data || []
    const byFormat = tab === 'all' ? list : list.filter((s) => s.counts[tab] > 0)
    return filterBy(byFormat, term, ['name', (s) => s.formats.map(formatLabel).join(' ')])
  }, [data, tab, term])

  return (
    <>
      <header className="page-head">
        <h1 className="page-title">Series</h1>
        <p className="cap">Completed, ongoing and upcoming tournaments</p>
      </header>

      <Notice>{warning}</Notice>

      <div className="slist__controls">
        <div className="chip-row" role="tablist" aria-label="Filter by format">
          {TABS.map((t) => (
            <button
              key={t.key}
              role="tab"
              aria-selected={tab === t.key}
              className="chip"
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <input
          className="input slist__search"
          type="search"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Search series by name…"
          aria-label="Search series"
        />
      </div>

      {loading ? (
        <SkeletonRows count={6} height={72} />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : shown.length === 0 ? (
        <Empty title="No series found">
          {term ? `Nothing matches “${term}”.` : 'No series listed for this format.'}
        </Empty>
      ) : (
        <>
          <p className="cap slist__count">
            {shown.length} series
          </p>
          <ul className="slist">
            {shown.map((s) => (
              <li key={s.id}>
                <Link to={`/series/${s.id}`} className="srow">
                  <div className="srow__main">
                    <span className="srow__name">{s.name}</span>
                    <span className="cap">
                      {s.startDate} – {s.endDate}
                      {s.matches ? ` · ${s.matches} matches` : ''}
                      {s.squads ? ` · ${s.squads} squads` : ''}
                    </span>
                  </div>
                  <div className="srow__formats">
                    {s.formats.length > 0 ? (
                      s.formats.map((f) => (
                        <span key={f} className="badge">
                          {formatLabel(f)} {s.counts[f]}
                        </span>
                      ))
                    ) : (
                      <span className="cap">—</span>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
