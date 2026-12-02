/**
 * Bundled sample data, shaped exactly like CricAPI responses.
 *
 * Detail endpoints resolve against the SAME lists the index pages render, so
 * clicking the fifth series really does open the fifth series. Returning one
 * fixed sample regardless of `id` makes a keyless app look broken rather than
 * merely unconfigured.
 *
 * Only loaded when there is no API key (or VITE_USE_FIXTURES=true); Vite
 * code-splits each JSON, so a configured deploy never downloads any of it.
 */

const files = import.meta.glob('./fixtures/*.json')

async function read(name) {
  const path = `./fixtures/${name}.json`
  if (!files[path]) throw new Error(`No sample data bundled for "${name}"`)
  const mod = await files[path]()
  return mod.default ?? mod
}

/**
 * @param {string} endpoint  CricAPI path segment
 * @param {object} params    query params the live call would have sent
 * @returns the same shape the provider puts in `body.data`
 */
export async function loadFixture(endpoint, params = {}) {
  const { id } = params

  switch (endpoint) {
    case 'series_info': {
      const [series, matches] = await Promise.all([read('series'), read('matches')])
      const info = series.find((s) => s.id === id) || series[0]
      return {
        info: {
          id: info.id,
          name: info.name,
          startdate: info.startDate,
          enddate: info.endDate,
          odi: info.odi,
          t20: info.t20,
          test: info.test,
          squads: info.squads,
          matches: info.matches,
        },
        matchList: matches.filter((m) => m.series_id === info.id),
      }
    }

    case 'match_info': {
      const matches = await read('matches')
      return matches.find((m) => m.id === id) || matches[0]
    }

    case 'match_scorecard': {
      const [matches, cards] = await Promise.all([read('matches'), read('scorecards')])
      const match = matches.find((m) => m.id === id) || matches[0]
      // Matches with no scores have no card — the UI shows an honest empty state.
      return { ...match, scorecard: cards[match.id] || [] }
    }

    default:
      return read(endpoint)
  }
}
