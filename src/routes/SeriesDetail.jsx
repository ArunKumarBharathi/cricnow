import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getSeriesInfo } from '../api/cricket.js'
import { useCricket } from '../hooks/useCricket.js'
import MatchTable from '../components/MatchTable.jsx'
import { Empty, ErrorState, Loading, Notice } from '../components/States.jsx'
import { formatLabel } from '../utils/format.js'
import './SeriesDetail.css'

/** Fixtures / Results tabs for one series, as the old series-info view had. */
export default function SeriesDetail() {
  const { id } = useParams()
  const { data, loading, error, warning, reload } = useCricket(
    () => getSeriesInfo(id),
    [id],
  )
  const [tab, setTab] = useState('fixtures')

  const groups = useMemo(() => {
    const matches = data?.matches || []
    return {
      fixtures: matches.filter((m) => m.state === 'upcoming'),
      results: matches.filter((m) => m.state === 'complete'),
      live: matches.filter((m) => m.state === 'live'),
    }
  }, [data])

  if (loading) return <Loading label="Loading series" />
  if (error) return <ErrorState message={error} onRetry={reload} />

  const info = data.info
  const shown = groups[tab]

  return (
    <>
      <header className="page-head">
        <Link to="/series" className="cap cap--quiet sdet__back">
          ← All series
        </Link>
        <h1 className="page-title">{info.name}</h1>
        <div className="sdet__meta">
          <span className="cap">
            {info.startDate} – {info.endDate}
          </span>
          {info.formats.map((f) => (
            <span key={f} className="badge">
              {formatLabel(f)} {info.counts[f]}
            </span>
          ))}
          {info.squads > 0 && <span className="badge">{info.squads} squads</span>}
        </div>
      </header>

      <Notice>{warning}</Notice>

      {groups.live.length > 0 && (
        <section className="sdet__live">
          <div className="section-head">
            <h2>In play</h2>
          </div>
          <MatchTable matches={groups.live} />
        </section>
      )}

      <div className="chip-row sdet__tabs" role="tablist" aria-label="Series matches">
        <button
          role="tab"
          aria-selected={tab === 'fixtures'}
          className="chip"
          onClick={() => setTab('fixtures')}
        >
          Fixtures ({groups.fixtures.length})
        </button>
        <button
          role="tab"
          aria-selected={tab === 'results'}
          className="chip"
          onClick={() => setTab('results')}
        >
          Results ({groups.results.length})
        </button>
      </div>

      {shown.length === 0 ? (
        <Empty title={tab === 'fixtures' ? 'No fixtures scheduled' : 'No results yet'}>
          {tab === 'fixtures'
            ? 'Every match in this series has already been played.'
            : 'This series hasn’t produced any results yet.'}
        </Empty>
      ) : (
        <MatchTable matches={shown} showResult={tab === 'results'} />
      )}
    </>
  )
}
