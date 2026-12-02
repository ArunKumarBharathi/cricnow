import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import './styles/global.css'

/**
 * Recover from a stale bundle.
 *
 * Routes lazy-load chunks, so a tab left open across a deploy asks for an
 * asset hash that no longer exists and the import rejects — the page looks
 * blank or broken until a manual reload. Reload once, automatically; the
 * sessionStorage flag stops it looping if the failure is something else.
 */
const RELOAD_FLAG = 'cricnow:chunk-reload'
const isStaleChunk = (reason) =>
  /dynamically imported module|Importing a module script failed|Failed to fetch dynamically/i.test(
    String(reason?.message || reason || ''),
  )

function recoverFromStaleBundle(reason) {
  if (!isStaleChunk(reason)) return
  try {
    if (sessionStorage.getItem(RELOAD_FLAG)) return
    sessionStorage.setItem(RELOAD_FLAG, '1')
  } catch {
    return // Can't track attempts, so don't risk a reload loop.
  }
  window.location.reload()
}

window.addEventListener('vite:preloadError', (e) => recoverFromStaleBundle(e.payload))
window.addEventListener('unhandledrejection', (e) => recoverFromStaleBundle(e.reason))
// A load that gets this far is healthy; clear the guard for next time.
window.addEventListener('load', () => {
  try {
    sessionStorage.removeItem(RELOAD_FLAG)
  } catch {
    /* storage unavailable — nothing to clear */
  }
})

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      {/* Outermost guard: an error in Nav, Footer or App itself would
          otherwise unmount everything and leave a blank page. */}
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </BrowserRouter>
  </React.StrictMode>,
)
