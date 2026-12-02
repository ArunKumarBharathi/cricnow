import { Component } from 'react'

/**
 * Stops one bad render from blanking the whole app.
 *
 * Without a boundary React unmounts the entire tree on a thrown render error,
 * which shows an empty page that only a reload recovers from. This catches it,
 * keeps the chrome, and offers a way out.
 *
 * `resetKey` (the current pathname) clears the error on navigation, so a
 * single broken route does not trap the user there.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null, stack: '' }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  /** Everything needed to diagnose a report, in one copyable block. */
  details() {
    const { error, stack } = this.state
    return [
      `path: ${window.location.pathname}`,
      `error: ${error?.name || 'Error'}: ${error?.message || String(error)}`,
      `ua: ${navigator.userAgent}`,
      stack ? `component stack:${stack}` : '',
      error?.stack ? `stack:\n${error.stack}` : '',
    ]
      .filter(Boolean)
      .join('\n')
  }

  componentDidUpdate(prev) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null, stack: '' })
    }
  }

  componentDidCatch(error, info) {
    // No error-reporting backend, so make the console copy complete.
    this.setState({ stack: info?.componentStack || '' })
    console.error('CricNow render error:', error, info?.componentStack)
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children

    return (
      <div className="state" role="alert">
        <p className="cap cap--quiet">Something broke</p>
        <h3>This page hit an error</h3>
        <p>
          {error.message || 'An unexpected error occurred while rendering.'}
        </p>
        <details style={{ maxWidth: '62ch', textAlign: 'left', marginTop: 4 }}>
          <summary className="cap" style={{ cursor: 'pointer' }}>Technical details</summary>
          <pre
            className="mono"
            style={{
              whiteSpace: 'pre-wrap',
              fontSize: 11,
              color: 'var(--faint)',
              marginTop: 8,
              maxHeight: 220,
              overflow: 'auto',
            }}
          >
            {this.details()}
          </pre>
        </details>

        <div className="chip-row" style={{ justifyContent: 'center', marginTop: 8 }}>
          <button
            className="chip is-active"
            onClick={() => this.setState({ error: null, stack: '' })}
          >
            Try again
          </button>
          <button className="chip" onClick={() => window.location.reload()}>
            Reload page
          </button>
          <button
            className="chip"
            onClick={() => navigator.clipboard?.writeText(this.details())}
          >
            Copy details
          </button>
        </div>
      </div>
    )
  }
}
