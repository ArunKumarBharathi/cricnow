import { overs, scoreLine } from '../utils/format.js'
import './Scorecard.css'

/** Builds the "b 2, lb 4, w 3, nb 1" breakdown, skipping zeroes. */
function extrasDetail(e) {
  const parts = [
    ['b', e.byes],
    ['lb', e.legByes],
    ['w', e.wides],
    ['nb', e.noBalls],
    ['p', e.penalty],
  ].filter(([, v]) => v > 0)
  return parts.length ? parts.map(([k, v]) => `${k} ${v}`).join(', ') : '—'
}

function Batting({ rows, extras, totals }) {
  // Contribution bar: each batter's runs as a share of the innings top score.
  // Length carries the magnitude, so the fill colour is constant.
  const top = Math.max(1, ...rows.map((b) => b.runs))

  return (
    <table className="sc">
      <thead>
        <tr>
          <th scope="col">Batting</th>
          <th scope="col" className="sc__how" />
          <th scope="col">R</th>
          <th scope="col">B</th>
          <th scope="col">4s</th>
          <th scope="col">6s</th>
          <th scope="col">SR</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((b, i) => (
          <tr key={`${b.id || b.name}-${i}`}>
            <th scope="row" className="sc__name">
              {b.name}
              {!b.out && <span className="sc__notout" title="Not out">*</span>}
            </th>
            <td className="sc__how">{b.howOut}</td>
            <td className="mono sc__runs">
              <span className="sc__runs-val">{b.runs}</span>
              <span className="bar sc__contrib" aria-hidden="true">
                <span className="bar__fill" style={{ width: `${(b.runs / top) * 100}%` }} />
              </span>
            </td>
            <td className="mono">{b.balls}</td>
            <td className="mono">{b.fours}</td>
            <td className="mono">{b.sixes}</td>
            <td className="mono">{b.strikeRate || '—'}</td>
          </tr>
        ))}
        <tr className="sc__extras">
          <th scope="row">Extras</th>
          <td className="sc__how">{extrasDetail(extras)}</td>
          <td className="mono sc__runs">{extras.total}</td>
          <td colSpan="4" />
        </tr>
      </tbody>
      <tfoot>
        <tr className="sc__total">
          <th scope="row">Total</th>
          <td className="sc__how">
            {overs(totals.overs)} ov
            {totals.runRate ? ` · RR ${totals.runRate}` : ''}
          </td>
          <td className="mono sc__runs" colSpan="5">
            {scoreLine(totals.runs, totals.wickets)}
          </td>
        </tr>
      </tfoot>
    </table>
  )
}

function Bowling({ rows }) {
  return (
    <table className="sc">
      <thead>
        <tr>
          <th scope="col">Bowling</th>
          <th scope="col">O</th>
          <th scope="col">M</th>
          <th scope="col">R</th>
          <th scope="col">W</th>
          <th scope="col">Econ</th>
          <th scope="col">Wd</th>
          <th scope="col">Nb</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((b, i) => (
          <tr key={`${b.id || b.name}-${i}`}>
            <th scope="row" className="sc__name">{b.name}</th>
            <td className="mono">{overs(b.overs)}</td>
            <td className="mono">{b.maidens}</td>
            <td className="mono">{b.runs}</td>
            <td className="mono sc__runs">{b.wickets}</td>
            <td className="mono">{b.economy || '—'}</td>
            <td className="mono">{b.wides}</td>
            <td className="mono">{b.noBalls}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Fielding — data CricAPI provides that the old app never showed. */
function Fielding({ rows }) {
  const describe = (f) =>
    [
      f.catches && `${f.catches} ${f.catches === 1 ? 'catch' : 'catches'}`,
      f.stumpings && `${f.stumpings} st`,
      f.runOuts && `${f.runOuts} run out`,
    ]
      .filter(Boolean)
      .join(', ')

  return (
    <div className="sc__fielding">
      <p className="cap">Fielding</p>
      <ul>
        {rows.map((f, i) => (
          <li key={`${f.id || f.name}-${i}`}>
            <span className="sc__name">{f.name}</span>
            <span className="cap">{describe(f)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function Scorecard({ innings }) {
  const hasBatting = innings.batting.length > 0
  const hasBowling = innings.bowling.length > 0

  if (!hasBatting && !hasBowling) {
    return <p className="cap" style={{ padding: '18px 0' }}>No scorecard recorded for this innings.</p>
  }

  return (
    <div className="sc__wrap">
      {hasBatting && (
        <div className="sc__scroll">
          <Batting rows={innings.batting} extras={innings.extras} totals={innings.totals} />
        </div>
      )}
      {hasBowling && (
        <div className="sc__scroll">
          <Bowling rows={innings.bowling} />
        </div>
      )}
      {innings.fielding.length > 0 && <Fielding rows={innings.fielding} />}
    </div>
  )
}
