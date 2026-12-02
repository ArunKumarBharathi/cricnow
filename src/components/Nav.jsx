import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import BallMark from './BallMark.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import './Nav.css'

const LINKS = [
  { to: '/', label: 'Live', end: true },
  { to: '/series', label: 'Series' },
  { to: '/fixtures', label: 'Fixtures' },
  { to: '/results', label: 'Results' },
]

export default function Nav() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()

  // Close the mobile menu whenever the route changes. Block body on purpose:
  // a concise arrow would return setOpen's value as the effect's cleanup.
  useEffect(() => {
    setOpen(false)
  }, [pathname])

  return (
    <header className="nav">
      <div className="shell nav__inner">
        <NavLink to="/" className="nav__brand">
          <BallMark size={21} className="nav__mark" />
          <span className="nav__wordmark">
            Cric<span className="nav__brand-accent">Now</span>
          </span>
        </NavLink>

        <nav id="nav-links" className={`nav__links${open ? ' is-open' : ''}`}>
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) => `nav__link${isActive ? ' is-active' : ''}`}
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        {/* Outside the collapsible menu, so it stays reachable on mobile. */}
        <ThemeToggle />

        <button
          className="nav__toggle"
          aria-expanded={open}
          aria-controls="nav-links"
          aria-label="Toggle navigation"
          onClick={() => setOpen((o) => !o)}
        >
          <span />
          <span />
        </button>
      </div>
    </header>
  )
}
