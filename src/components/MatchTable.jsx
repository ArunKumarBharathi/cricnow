import { Link } from 'react-router-dom'
import StatusBadge from './StatusBadge.jsx'
import { formatLabel, longDate, scoreLine, overs, shortDate } from '../utils/format.js'
import './MatchTable.css'

/**
 * Compact match rows for Fixtures / Results / a series' match list.
 * Rows are real links so deep-linking and middle-click work; the old app
 * put routerLink on a <p> inside a <td>, which did neither.
 *
 * `compact` drops the venue and shortens the date, so a sidebar list reads
 * differently from the main list rather than duplicating it.
 */
function MatchRow({ match, showResult, compact, flat }) {
  const { id, state, format, date, title, venue, innings, status } = match
  const live = state === 'live'

  // An upcoming match has no score and no result, so the side column would
  // render as an empty bordered block. Leave it out entirely.
  const hasAside = innings.length > 0 || (showResult && Boolean(status))

  return (
    <li>
      <Link
        to={`/match/${id}`}
        className={`mrow${compact ? ' mrow--compact' : ''}${flat ? ' mrow--flat' : ''}`}
      >
        <div className="mrow__main">
          <div className="mrow__head">
            <StatusBadge state={state} />
            <span className="cap cap--quiet">{formatLabel(format)}</span>
            <span className="cap cap--quiet mrow__date">
              {compact ? shortDate(date) : longDate(date)}
            </span>
          </div>
          <span className="mrow__teams">{title}</span>
          {!compact && venue && <span className="cap cap--quiet mrow__venue">{venue}</span>}
        </div>

        {hasAside && (
          <div className="mrow__side">
            {innings.length > 0 && (
              <span className="mrow__score">
                {innings.map((inn, i) => (
                  <span key={i} className={`mrow__inn mono${live ? ' is-live' : ''}`}>
                    {scoreLine(inn.runs, inn.wickets)}
                    <span className="mrow__ov">({overs(inn.overs)})</span>
                  </span>
                ))}
              </span>
            )}
            {showResult && status && <span className="mrow__result">{status}</span>}
          </div>
        )}
      </Link>
    </li>
  )
}

export default function MatchTable({
  matches,
  showResult = true,
  compact = false,
  flat = false,
}) {
  return (
    <ul className={`mtable${flat ? ' mtable--flat' : ''}`}>
      {matches.map((m) => (
        <MatchRow
          key={m.id}
          match={m}
          showResult={showResult}
          compact={compact}
          flat={flat}
        />
      ))}
    </ul>
  )
}
