import { useMemo, useState } from 'react'
import { getFixtures, getResults } from '../api/cricket.js'
import { useCricket } from '../hooks/useCricket.js'
import MatchTable from '../components/MatchTable.jsx'
import { Empty, ErrorState, Notice, SkeletonRows } from '../components/States.jsx'
import { filterBy, formatLabel, longDate } from '../utils/format.js'

/**
 * Serves both /fixtures and /results — the old `/fixResult/:id` route with
 * the id in the path replaced by two real URLs.
 *
 * The search box is a plain substring filter over teams, venue and date,
 * replacing ng2-search-filter.
 */
export default function MatchList({ mode }) {
  const isResults = mode === 'results'
  const { data, loading, error, warning, reload } = useCricket(
    () => (isResults ? getResults() : getFixtures()),
    [mode],
  )
  const [term, setTerm] = useState('')

  const shown = useMemo(
    () =>
      filterBy(data || [], term, [
        'title',
        'venue',
        'status',
        (m) => formatLabel(m.format),
        (m) => longDate(m.date),
        (m) => m.teams.map((t) => `${t.name} ${t.short}`).join(' '),
      ]),
    [data, term],
  )

  return (
    <>
      <header className="page-head">
        <h1 className="page-title">{isResults ? 'Results' : 'Fixtures'}</h1>
        <p className="cap">
          {isResults ? 'Recently completed matches' : 'Matches yet to be played'}
        </p>
      </header>

      <Notice>{warning}</Notice>

      <input
        className="input"
        type="search"
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        placeholder="Search by team, venue or date…"
        aria-label={`Search ${isResults ? 'results' : 'fixtures'}`}
        style={{ marginBottom: 18 }}
      />

      {loading ? (
        <SkeletonRows count={7} height={76} />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : shown.length === 0 ? (
        <Empty title={term ? 'Nothing matches that search' : 'Nothing listed'}>
          {term
            ? `No ${isResults ? 'results' : 'fixtures'} match “${term}”.`
            : `The provider has no ${isResults ? 'results' : 'fixtures'} right now.`}
        </Empty>
      ) : (
        <>
          <p className="cap" style={{ margin: '0 0 12px' }}>
            {shown.length} match{shown.length === 1 ? '' : 'es'}
            {term ? ` matching “${term}”` : ''}
          </p>
          <MatchTable matches={shown} showResult={isResults} />
        </>
      )}
    </>
  )
}
