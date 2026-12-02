import { overs, scoreLine } from '../utils/format.js'
import './ScoreReadout.css'

/**
 * HUD-style score readout — a team crest, the team name, then runs/wickets
 * and overs in mono. Replaces the old Bootstrap table rows.
 */
export default function ScoreReadout({ team, short, innings, live }) {
  return (
    <div className={`readout${live ? ' readout--live' : ''}`}>
      <span className="readout__crest" aria-hidden="true">{short}</span>
      <span className="readout__team">{team}</span>
      {innings.length > 0 ? (
        <span className="readout__figures">
          {innings.map((inn, i) => (
            <span key={i} className="readout__inn">
              <b className="mono">{scoreLine(inn.runs, inn.wickets)}</b>
              <span className="cap cap--quiet readout__ov">{overs(inn.overs)} ov</span>
            </span>
          ))}
        </span>
      ) : (
        <span className="cap cap--quiet readout__yet">Yet to bat</span>
      )}
    </div>
  )
}
