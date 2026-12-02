import { Link } from 'react-router-dom'
import StatusBadge from './StatusBadge.jsx'
import { formatLabel, longDate, overs, scoreLine, timeOfDay } from '../utils/format.js'
import './FeaturedMatch.css'

/**
 * The home page's focal point: one match rendered large.
 *
 * Prefers a live match, then the next fixture, then the latest result — so the
 * hero is never generic marketing copy, it is always the thing you came for.
 *
 * The bars compare innings totals. Length encodes runs (constant fill colour,
 * since colour is not carrying magnitude), and each bar sits beside its team
 * name, so identity never depends on colour.
 */
export default function FeaturedMatch({ match, className = '' }) {
  const live = match.state === 'live'
  const byTeam = (name) => match.innings.filter((i) => i.team === name)
  const peak = Math.max(1, ...match.innings.map((i) => i.runs))

  const lede =
    match.state === 'live'
      ? 'Live right now'
      : match.state === 'upcoming'
        ? 'Up next'
        : 'Latest result'

  return (
    <section className={`feat panel ticked${live ? ' panel--lit feat--live' : ''} ${className}`.trim()}>
      <div className="feat__top">
        <div className="feat__tags">
          <StatusBadge state={match.state}>{live ? 'Live' : undefined}</StatusBadge>
          <span className="cap">{formatLabel(match.format)}</span>
        </div>
        <span className="cap cap--quiet feat__when">
          {longDate(match.date)}
          {match.state === 'upcoming' && timeOfDay(match.date) ? ` · ${timeOfDay(match.date)}` : ''}
        </span>
      </div>

      <p className="cap feat__lede">{lede}</p>
      <h1 className="feat__title grad">{match.title}</h1>

      <div className="feat__teams">
        {match.teams.map((t) => {
          const inns = byTeam(t.name)
          const total = inns.reduce((sum, i) => sum + i.runs, 0)
          return (
            <div key={t.name} className="feat__team">
              <span className="feat__crest mono" aria-hidden="true">{t.short}</span>
              <span className="feat__name">{t.name}</span>

              <span className="feat__figures">
                {inns.length > 0 ? (
                  inns.map((inn, i) => (
                    <span key={i} className="feat__inn">
                      <b className="mono">{scoreLine(inn.runs, inn.wickets)}</b>
                      <span className="cap cap--quiet">{overs(inn.overs)} ov</span>
                    </span>
                  ))
                ) : (
                  <span className="cap cap--quiet">Yet to bat</span>
                )}
              </span>

              {inns.length > 0 && (
                <div
                  className="bar feat__bar"
                  role="img"
                  aria-label={`${t.name}: ${total} runs`}
                >
                  <div
                    className={`bar__fill${live ? ' bar__fill--bright' : ''}`}
                    style={{ width: `${(total / peak) * 100}%` }}
                  />
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className="feat__foot">
        <p className={`feat__status${live ? ' feat__status--live' : ''}`}>{match.status}</p>
        <Link to={`/match/${match.id}`} className="chip is-active feat__cta">
          {match.state === 'upcoming' ? 'Match details' : 'Full scorecard'} →
        </Link>
      </div>

      {match.venue && <p className="cap cap--quiet feat__venue">{match.venue}</p>}
    </section>
  )
}
