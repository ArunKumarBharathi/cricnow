import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import Nav from './components/Nav.jsx'
import Footer from './components/Footer.jsx'
import Home from './routes/Home.jsx'
import SeriesList from './routes/SeriesList.jsx'
import SeriesDetail from './routes/SeriesDetail.jsx'
import MatchList from './routes/MatchList.jsx'
import MatchDetails from './routes/MatchDetails.jsx'
import NotFound from './routes/NotFound.jsx'

/**
 * Start each route at the top, the way a full page load would.
 *
 * The body must be a block. With a concise arrow the effect returns whatever
 * scrollTo returns, and React treats that as the cleanup function — Chrome
 * 158 returns a non-undefined value there, so leaving any page threw
 * "TypeError: N is not a function" and blanked the app. Never let an effect
 * return an expression you did not mean as cleanup.
 */
function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}

export default function App() {
  const { pathname } = useLocation()

  return (
    <>
      <div className="ambient" aria-hidden="true" />
      <Nav />
      <ScrollToTop />
      <main className="shell" style={{ minHeight: '70vh' }}>
        {/* Keyed on the path so a broken route clears when you navigate away. */}
        <ErrorBoundary resetKey={pathname}>
          <Routes>
            <Route path="/" element={<Home />} />
            {/* The Angular app had both "" and "home" pointing at the same view. */}
            <Route path="/home" element={<Home />} />
            <Route path="/series" element={<SeriesList />} />
            <Route path="/series/:id" element={<SeriesDetail />} />
            <Route path="/fixtures" element={<MatchList mode="fixtures" />} />
            <Route path="/results" element={<MatchList mode="results" />} />
            <Route path="/match/:id" element={<MatchDetails />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </ErrorBoundary>
      </main>
      <Footer />
    </>
  )
}
