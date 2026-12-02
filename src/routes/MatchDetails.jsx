import { Link, useParams } from 'react-router-dom'
import { getMatchScorecard } from '../api/cricket.js'
import { useCricket } from '../hooks/useCricket.js'
import InningsAccordion from '../components/InningsAccordion.jsx'
import ScoreReadout from '../components/ScoreReadout.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { Empty, ErrorState, Loading, Notice } from '../components/States.jsx'
import { formatLabel, longDate, timeOfDay, year } from '../utils/format.js'
import './MatchDetails.css'

/** Builds the toss line from CricAPI's tossWinner + tossChoice pair. */
function tossLine(match) {
  if (!match.tossWinner) return null
  const choice = match.tossChoice === 'bowl' ? 'field' : match.tossChoice || 'bat'
  return `${match.tossWinner} won the toss and elected to ${choice}`
}

export default function MatchDetails() {
  const { id } = useParams()
  const { data, loading, error, warning, reload } = useCricket(
    () => getMatchScorecard(id),
    [id],
  )

  if (loading) return <Loading label="Loading scorecard" />
  if (error) return <ErrorState message={error} onRetry={reload} />

  const { match, innings } = data
  const live = match.state === 'live'
  const byTeam = (name) => match.innings.filter((i) => i.team === name)

  const details = [
    ['Venue', match.venue],
    ['Date', match.date ? `${longDate(match.date)}${timeOfDay(match.date) ? ` · ${timeOfDay(match.date)}` : ''}` : null],
    ['Format', formatLabel(match.format)],
    ['Toss', tossLine(match)],
    ['Result', match.status],
    ['Season', match.date ? year(match.date) : null],
  ].filter(([, v]) => v)

  return (
    <>
      <header className="page-head mdet__head">
        <Link to="/" className="cap cap--quiet mdet__back">
          ← Back to live scores
        </Link>

        <div className="mdet__badges">
          <StatusBadge state={match.state} />
          <span className="cap">{formatLabel(match.format)}</span>
        </div>

        <h1 className="mdet__title">{match.title}</h1>
      </header>

      <Notice>{warning}</Notice>

      <section className={`panel mdet__hud${live ? ' mdet__hud--live' : ''}`}>
        {match.teams.map((t) => (
          <ScoreReadout
            key={t.name}
            team={t.name}
            short={t.short}
            innings={byTeam(t.name)}
            live={live}
          />
        ))}
        <p className={`mdet__status${live ? ' mdet__status--live' : ''}`}>{match.status}</p>
      </section>

      <div className="mdet__grid">
        <section>
          <div className="section-head">
            <h2>Scorecard</h2>
          </div>
          {innings.length === 0 ? (
            <Empty title="No scorecard yet">
              {match.state === 'upcoming'
                ? 'This match hasn’t started — the scorecard appears once play begins.'
                : 'The provider hasn’t published a scorecard for this match.'}
            </Empty>
          ) : (
            <InningsAccordion innings={innings} />
          )}
        </section>

        <aside>
          <div className="section-head">
            <h2>Match details</h2>
          </div>
          <dl className="panel mdet__facts">
            {details.map(([label, value]) => (
              <div key={label} className="mdet__fact">
                <dt className="cap">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>

          {match.seriesId && (
            <Link to={`/series/${match.seriesId}`} className="chip mdet__series">
              View full series →
            </Link>
          )}
        </aside>
      </div>
    </>
  )
}
