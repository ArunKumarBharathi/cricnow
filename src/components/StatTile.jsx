import './StatTile.css'

/**
 * A single headline number. Per the project's dataviz rules a lone figure is
 * a stat tile, not a chart — so there is no plot, no axis and no legend, just
 * the value, what it counts, and one line of context.
 */
export default function StatTile({ label, value, unit, note, live = false, className = '' }) {
  return (
    <div className={`stat panel ${className}`.trim()}>
      <p className="cap stat__label">
        {live && <span className="badge__dot stat__dot" aria-hidden="true" />}
        {label}
      </p>
      <p className={`stat__value mono${live ? ' stat__value--live' : ''}`}>
        {value}
        {unit && <span className="stat__unit">{unit}</span>}
      </p>
      {note && <p className="cap cap--quiet stat__note">{note}</p>}
    </div>
  )
}
