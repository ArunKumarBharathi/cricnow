/** Loading, error, empty and degraded-data notices. */

export function Loading({ label = 'Loading' }) {
  return (
    <div className="state" role="status" aria-live="polite">
      <div className="spinner" />
      <p className="cap">{label}</p>
    </div>
  )
}

export function SkeletonRows({ count = 5, height = 62 }) {
  return (
    <div style={{ display: 'grid', gap: 10 }} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="skeleton" style={{ height }} />
      ))}
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="state" role="alert">
      <h3>Couldn&rsquo;t load that</h3>
      <p>{message}</p>
      {onRetry && (
        <button className="chip is-active" onClick={onRetry} style={{ marginTop: 6 }}>
          Try again
        </button>
      )}
    </div>
  )
}

export function Empty({ title = 'Nothing here yet', children }) {
  return (
    <div className="state">
      <h3>{title}</h3>
      {children && <p>{children}</p>}
    </div>
  )
}

/** Tells the viewer when numbers are cached or sample data rather than live. */
export function Notice({ children, tag = 'Note' }) {
  if (!children) return null
  return (
    <div className="notice">
      <span className="notice__tag">{tag}</span>
      <span>{children}</span>
    </div>
  )
}
