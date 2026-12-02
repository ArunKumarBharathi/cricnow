import { useEffect, useState } from 'react'
import { onQuotaChange, quota, usingFixtures } from '../api/cricket.js'
import './Footer.css'

/**
 * Surfaces provider attribution and the remaining daily quota, which CricAPI
 * reports on every response. Handy on a free tier capped at 100 hits/day.
 */
export default function Footer() {
  const [q, setQ] = useState({ ...quota })

  // onQuotaChange returns its unsubscribe — that IS the cleanup, deliberately.
  useEffect(() => {
    const unsubscribe = onQuotaChange(setQ)
    return unsubscribe
  }, [])

  const showQuota = !usingFixtures && q.hitsToday !== null && q.hitsLimit !== null

  return (
    <footer className="foot">
      <div className="shell foot__inner">
        <span className="cap">
          Data by{' '}
          <a href="https://cricapi.com" target="_blank" rel="noreferrer noopener" className="foot__link">
            CricAPI
          </a>
        </span>

        {usingFixtures ? (
          <span className="cap foot__chip">Sample data</span>
        ) : showQuota ? (
          <span className={`cap foot__chip${q.exhausted ? ' is-spent' : ''}`}>
            {q.hitsToday}/{q.hitsLimit} requests today
          </span>
        ) : null}
      </div>
    </footer>
  )
}
