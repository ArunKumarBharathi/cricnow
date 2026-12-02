/**
 * LIVE / UPCOMING / RESULT pill. Only LIVE is coloured; the other two are
 * told apart by their label and border weight, so state never depends on a
 * second hue.
 */
export default function StatusBadge({ state, children }) {
  if (state === 'live') {
    return (
      <span className="badge badge--live">
        <span className="badge__dot" />
        {children || 'Live'}
      </span>
    )
  }
  if (state === 'upcoming') {
    return <span className="badge badge--next">{children || 'Upcoming'}</span>
  }
  return <span className="badge badge--done">{children || 'Result'}</span>
}
