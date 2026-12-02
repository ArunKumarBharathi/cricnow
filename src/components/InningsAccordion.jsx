import { useState } from 'react'
import Scorecard from './Scorecard.jsx'
import { overs, scoreLine } from '../utils/format.js'
import './InningsAccordion.css'

/**
 * Collapsible innings panels, replacing the Bootstrap accordion.
 * The first innings starts open, as it did in the Angular version.
 */
export default function InningsAccordion({ innings }) {
  const [openIndex, setOpenIndex] = useState(0)

  return (
    <div className="acc">
      {innings.map((inn, i) => {
        const isOpen = openIndex === i
        const panelId = `innings-panel-${i}`
        return (
          <div key={inn.label || i} className={`acc__item panel${isOpen ? ' is-open' : ''}`}>
            <h3>
              <button
                className="acc__head"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenIndex(isOpen ? -1 : i)}
              >
                <span className="acc__label">{inn.label || `Innings ${i + 1}`}</span>
                <span className="acc__score mono">
                  {scoreLine(inn.totals.runs, inn.totals.wickets)}
                  <span className="cap acc__ov">({overs(inn.totals.overs)} ov)</span>
                </span>
                <span className="acc__chev" aria-hidden="true" />
              </button>
            </h3>
            <div id={panelId} className="acc__body" hidden={!isOpen}>
              <Scorecard innings={inn} />
            </div>
          </div>
        )
      })}
    </div>
  )
}
