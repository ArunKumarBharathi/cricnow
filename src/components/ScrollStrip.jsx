import './ScrollStrip.css'

/**
 * Horizontal scroll-snap strip — the replacement for slick-carousel
 * (and therefore for jQuery). No JS, no DOM manipulation: just overflow
 * plus scroll-snap, which also keeps native touch momentum on mobile.
 */
export default function ScrollStrip({ children, label }) {
  return (
    <div className="strip" role="region" aria-label={label} tabIndex={0}>
      <div className="strip__track">{children}</div>
    </div>
  )
}
