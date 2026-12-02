import { Link } from 'react-router-dom'
import { getLiveMatches, getMatches, getSeries } from '../api/cricket.js'
import { useCricket } from '../hooks/useCricket.js'
import FeaturedMatch from '../components/FeaturedMatch.jsx'
import MatchCard from '../components/MatchCard.jsx'
import MatchTable from '../components/MatchTable.jsx'
import StatTile from '../components/StatTile.jsx'
import { Empty, ErrorState, Notice } from '../components/States.jsx'
import './Home.css'

const QUICK_LINKS = [
  { to: '/series', label: 'All series', note: 'Every tournament, by format' },
  { to: '/fixtures', label: 'Fixtures', note: 'What’s coming up' },
  { to: '/results', label: 'Results', note: 'Recently completed' },
]

/** A Test in progress beats a match that has not started. */
function pickFeatured(live, all) {
  if (live.length > 0) {
    return [...live].sort((a, b) => b.innings.length - a.innings.length)[0]
  }
  const upcoming = all.filter((m) => m.state === 'upcoming')
  if (upcoming.length > 0) {
    return [...upcoming].sort((a, b) => Date.parse(a.date) - Date.parse(b.date))[0]
  }
  return all.find((m) => m.state === 'complete') || null
}

export default function Home() {
  const live = useCricket(getLiveMatches)
  const all = useCricket(getMatches)
  const series = useCricket(getSeries)

  const liveList = live.data || []
  const allList = all.data || []
  const featured = pickFeatured(liveList, allList)
  const otherLive = (featured ? liveList.filter((m) => m.id !== featured.id) : liveList).slice(0, 2)
  const upcoming = allList.filter((m) => m.state === 'upcoming').slice(0, 5)
  const recent = allList.filter((m) => m.state === 'complete').slice(0, 4)
  const seriesList = series.data || []

  const booting = live.loading || all.loading

  if (!booting && live.error && all.error) {
    return (
      <>
        <Notice>{live.warning || all.warning}</Notice>
        <ErrorState message={live.error} onRetry={live.reload} />
      </>
    )
  }

  return (
    <>
      <Notice>{live.warning || all.warning}</Notice>

      <div className="bento">
        {/* Lead tile — the match itself, not marketing copy. */}
        {booting ? (
          <div className="skeleton t-4 home__lead-skeleton" aria-hidden="true" />
        ) : featured ? (
          <FeaturedMatch match={featured} className="t-4" />
        ) : (
          <div className="panel t-4">
            <Empty title="No matches to show">
              The provider has nothing listed right now.
            </Empty>
          </div>
        )}

        {/* Stat + links stacked, so the right column fills the lead's height
            instead of leaving two stretched, half-empty tiles. */}
        <div className="t-2 home__side">
          <StatTile
            label="Live now"
            value={booting ? '—' : liveList.length}
            unit={liveList.length === 1 ? 'match' : 'matches'}
            note={booting ? '' : `${allList.length} in the current window`}
            live={liveList.length > 0}
          />
          <nav className="panel home__links" aria-label="Browse">
            {QUICK_LINKS.map((l) => (
              <Link key={l.to} to={l.to} className="home__link">
                <span className="home__link-label">{l.label}</span>
                <span className="cap cap--quiet">{l.note}</span>
                <span className="home__link-arrow" aria-hidden="true">→</span>
              </Link>
            ))}
          </nav>
        </div>

        {/* Remaining live matches, one tile each. */}
        {otherLive.map((m) => (
          <MatchCard key={m.id} match={m} className={otherLive.length === 1 ? 't-6' : 't-3'} />
        ))}

        <section className="panel t-4 home__tile">
          <div className="section-head">
            <h2>Coming up</h2>
            <Link to="/fixtures" className="cap home__more">All fixtures →</Link>
          </div>
          {booting ? (
            <div className="skeleton home__list-skeleton" aria-hidden="true" />
          ) : upcoming.length === 0 ? (
            <Empty title="No fixtures listed" />
          ) : (
            <MatchTable matches={upcoming} showResult={false} flat />
          )}
        </section>

        <section className="panel t-2 home__tile">
          <div className="section-head">
            <h2>Results</h2>
            <Link to="/results" className="cap home__more">All →</Link>
          </div>
          {booting ? (
            <div className="skeleton home__list-skeleton" aria-hidden="true" />
          ) : recent.length === 0 ? (
            <Empty title="No results yet" />
          ) : (
            <MatchTable matches={recent} compact flat />
          )}
        </section>

        {seriesList.length > 0 && (
          <section className="panel t-6 home__tile">
            <div className="section-head">
              <h2>Active series</h2>
              <Link to="/series" className="cap home__more">Browse all →</Link>
            </div>
            <div className="home__series">
              {seriesList.slice(0, 6).map((s) => (
                <Link key={s.id} to={`/series/${s.id}`} className="home__series-tile">
                  <span className="home__series-name">{s.name}</span>
                  <span className="cap cap--quiet">
                    {s.startDate} – {s.endDate}
                    {s.matches ? ` · ${s.matches} matches` : ''}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  )
}
