import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Fetch-on-mount with a loading gate — the React stand-in for the Angular
 * resolvers (ScoreCardResolveService, SeriesResolveService, FixResultService).
 * The resolvers blocked navigation until data arrived; here the route renders
 * immediately and shows a loading state, which is the better behaviour.
 *
 * @param {Function} fetcher  returns { data, source?, warning? }
 * @param {Array} deps        re-fetch when these change (e.g. a route param)
 * @returns {{data, loading, error, source, warning, reload}}
 */
export function useCricket(fetcher, deps = []) {
  const [state, setState] = useState({
    data: null,
    loading: true,
    error: null,
    source: null,
    warning: null,
  })

  // Keep the fetcher in a ref so an inline arrow function does not retrigger.
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher

  const [nonce, setNonce] = useState(0)
  const reload = useCallback(() => setNonce((n) => n + 1), [])

  useEffect(() => {
    let active = true
    setState((s) => ({ ...s, loading: true, error: null }))

    fetcherRef
      .current()
      .then((res) => {
        if (!active) return
        setState({
          data: res.data,
          loading: false,
          error: null,
          source: res.source ?? null,
          warning: res.warning ?? null,
        })
      })
      .catch((err) => {
        if (!active) return
        setState({
          data: null,
          loading: false,
          error: err.message || 'Something went wrong',
          source: null,
          warning: null,
        })
      })

    // Ignore results from a superseded request (e.g. fast param changes).
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce])

  return { ...state, reload }
}
