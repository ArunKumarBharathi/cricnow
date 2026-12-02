import { Link } from 'react-router-dom'
import StatusBadge from './StatusBadge.jsx'
import ScoreReadout from './ScoreReadout.jsx'
import { formatLabel, longDate, timeOfDay } from '../utils/format.js'
import './MatchCard.css'

/**
 * One match as a tile. Live matches get a periwinkle edge and a soft halo.
 * The whole card links to the scorecard.
 */
export default function MatchCard({ match, className = '' }) {
  const { state, teams, innings, venue, status, format, date, title } = match
  const live = state === 'live'

  // Pair each team with the innings it batted, so order follows the teams list.
  const byTeam = (name) => innings.filter((i) => i.team === name)

  return (
    <Link
      to={`/match/${match.id}`}
      className={`mcard panel${live ? ' mcard--live' : ''} ${className}`.trim()}
      aria-label={`${title} — ${status}`}
    >
      <div className="mcard__top">
        <StatusBadge state={state} />
        <span className="cap cap--quiet">{formatLabel(format)}</span>
      </div>

      <h3 className="mcard__title">{title}</h3>

      <div className="mcard__teams">
        {teams.length > 0 ? (
          teams.map((t) => (
            <ScoreReadout
              key={t.name}
              team={t.name}
              short={t.short}
              innings={byTeam(t.name)}
              live={live}
            />
          ))
        ) : (
          <p className="cap cap--quiet">Teams to be confirmed</p>
        )}
      </div>

      <p className={`mcard__status${live ? ' mcard__status--live' : ''}`}>{status}</p>

      <div className="mcard__meta">
        {venue && <span className="cap cap--quiet mcard__venue">{venue}</span>}
        <span className="cap cap--quiet">
          {longDate(date)}
          {state === 'upcoming' && timeOfDay(date) ? ` · ${timeOfDay(date)}` : ''}
        </span>
      </div>
    </Link>
  )
}
