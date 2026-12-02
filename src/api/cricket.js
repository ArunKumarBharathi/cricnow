/**
 * The app's only cricket data module.
 *
 * Components import these functions and nothing else, and every function
 * returns app-shaped objects rather than raw provider JSON. To move to a
 * different provider, rewrite the normalise* helpers below; no component
 * needs to change.
 *
 * Provider: CricAPI / cricketdata.org  (https://cricapi.com)
 *   currentMatches  -> live scores / home
 *   matches         -> fixtures and results
 *   series          -> series browsing
 *   series_info     -> one series + its match list
 *   match_info      -> match header
 *   match_scorecard -> full scorecard
 */

import { request } from './http.js'

export { usingFixtures, quota, onQuotaChange } from './http.js'

const TTL = {
  live: 60_000, // live scores move; keep this short
  list: 10 * 60_000,
  detail: 5 * 60_000,
}

/* ------------------------------------------------------------ normalise */

const num = (v) => (typeof v === 'number' ? v : Number.isFinite(parseFloat(v)) ? parseFloat(v) : 0)

/** "Chennai Super Kings Inning 1" -> "Chennai Super Kings" */
function teamFromInning(label = '') {
  return label.replace(/\s*inning\s*\d*\s*$/i, '').trim()
}

/**
 * Attribute an innings to one of the match's teams.
 *
 * The provider's `inning` labels are not clean: casing varies
 * ("andaman admirals Inning 1") and some are comma-joined
 * ("Team A,Team B Inning 1"), where the batting side is the LAST segment.
 * Matching the raw string against team names therefore fails often, which
 * leaves real scores rendering as "Yet to bat".
 *
 * Returns an exact member of `teams`, or null when it cannot be resolved —
 * callers render unattributed innings as their own row rather than guessing.
 */
function resolveInningTeam(label, teams) {
  const match = (segment) => {
    const lc = segment.trim().toLowerCase()
    if (!lc) return null
    return (
      teams.find((t) => t.toLowerCase() === lc) ||
      teams.find((t) => lc.startsWith(t.toLowerCase())) ||
      [...teams].sort((a, b) => b.length - a.length)
        .find((t) => lc.includes(t.toLowerCase())) ||
      null
    )
  }

  const segments = teamFromInning(label).split(',')
  for (let i = segments.length - 1; i >= 0; i -= 1) {
    const hit = match(segments[i])
    if (hit) return hit
  }
  return null
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const MONTH_LABEL = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/**
 * Series dates arrive in mixed shapes — one field as ISO ("2027-10-02"), the
 * other as "Nov 21", and month spellings vary ("Sep" vs "Sept"). Normalise
 * everything to "21 Nov" so a range reads consistently.
 */
function seriesDate(value) {
  if (!value) return ''
  const raw = String(value).trim()

  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
    const d = new Date(raw)
    if (!Number.isNaN(d.getTime())) return `${d.getUTCDate()} ${MONTH_LABEL[d.getUTCMonth()]}`
  }

  // "Nov 21" / "Sept 24"
  let m = raw.match(/^([A-Za-z]{3,9})\s+(\d{1,2})$/)
  if (m) {
    const idx = MONTHS.indexOf(m[1].slice(0, 3).toLowerCase())
    if (idx >= 0) return `${Number(m[2])} ${MONTH_LABEL[idx]}`
  }

  // "21 Nov" — already the target shape, but restyle the month spelling.
  m = raw.match(/^(\d{1,2})\s+([A-Za-z]{3,9})$/)
  if (m) {
    const idx = MONTHS.indexOf(m[2].slice(0, 3).toLowerCase())
    if (idx >= 0) return `${Number(m[1])} ${MONTH_LABEL[idx]}`
  }

  return raw
}

/** Initials for the team crest, e.g. "Kolkata Knight Riders" -> "KKR". */
export function teamInitials(name = '') {
  const words = name.replace(/[^\w\s]/g, ' ').split(/\s+/).filter(Boolean)
  if (!words.length) return '?'
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase()
  return words.slice(0, 3).map((w) => w[0]).join('').toUpperCase()
}

/**
 * Work out whether a match is upcoming, live or finished.
 *
 * `matchStarted`/`matchEnded` are the reliable signal but are not documented
 * on every endpoint, so fall back to the status text and then the date.
 */
function matchState(m) {
  if (m.matchEnded === true) return 'complete'
  const status = String(m.status || '')
  if (/^match not started|not started|scheduled|upcoming/i.test(status)) return 'upcoming'
  if (/\b(won by|won the match|drawn|tied|abandoned|no result|cancell?ed)\b/i.test(status)) {
    return 'complete'
  }
  if (m.matchStarted === true) return 'live'
  if (Array.isArray(m.score) && m.score.length > 0) return 'live'

  const start = Date.parse(m.dateTimeGMT ? `${m.dateTimeGMT}Z` : m.date)
  if (Number.isFinite(start)) return start > Date.now() ? 'upcoming' : 'live'
  return 'upcoming'
}

function normaliseMatch(m = {}) {
  const teams = Array.isArray(m.teams) ? m.teams : []
  const info = Array.isArray(m.teamInfo) ? m.teamInfo : []
  const byName = new Map(info.map((t) => [t.name, t]))

  return {
    id: m.id,
    title: m.name || teams.join(' vs '),
    status: m.status || '',
    format: (m.matchType || '').toLowerCase(),
    venue: m.venue || '',
    date: m.dateTimeGMT ? `${m.dateTimeGMT}Z` : m.date || null,
    seriesId: m.series_id || null,
    state: matchState(m),
    tossWinner: m.tossWinner || null,
    tossChoice: m.tossChoice || null,
    matchWinner: m.matchWinner || null,
    teams: teams.map((name) => ({
      name,
      short: byName.get(name)?.shortname || teamInitials(name),
      logo: byName.get(name)?.img || null,
    })),
    innings: (Array.isArray(m.score) ? m.score : []).map((s) => ({
      team: resolveInningTeam(s.inning || '', teams),
      label: teamFromInning(s.inning || '') || s.inning || '',
      runs: num(s.r),
      wickets: num(s.w),
      overs: num(s.o),
    })),
  }
}

/** Series list entries carry per-format match counts but no format label. */
function normaliseSeries(s = {}) {
  const counts = { test: num(s.test), odi: num(s.odi), t20: num(s.t20) }
  const formats = Object.entries(counts)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([f]) => f)

  return {
    id: s.id,
    name: s.name || 'Unnamed series',
    startDate: seriesDate(s.startDate || s.startdate || ''),
    endDate: seriesDate(s.endDate || s.enddate || ''),
    counts,
    formats,
    matches: num(s.matches),
    squads: num(s.squads),
  }
}

function normaliseInnings(inn = {}) {
  const totals = inn.totals || {}
  const extras = inn.extras || {}

  return {
    label: inn.inning || '',
    team: teamFromInning(inn.inning),
    totals: {
      runs: num(totals.R),
      wickets: num(totals.W),
      overs: num(totals.O),
      runRate: num(totals.RR),
    },
    extras: {
      total: num(extras.r),
      byes: num(extras.b),
      legByes: num(extras.lb),
      wides: num(extras.w),
      noBalls: num(extras.nb),
      penalty: num(extras.p),
    },
    batting: (inn.batting || []).map((b) => ({
      name: b.batsman?.name || '—',
      id: b.batsman?.id || null,
      howOut: b['dismissal-text'] || (b.dismissal ? b.dismissal : 'not out'),
      out: Boolean(b.dismissal),
      runs: num(b.r),
      balls: num(b.b),
      fours: num(b['4s']),
      sixes: num(b['6s']),
      strikeRate: num(b.sr),
    })),
    bowling: (inn.bowling || []).map((b) => ({
      name: b.bowler?.name || '—',
      id: b.bowler?.id || null,
      overs: num(b.o),
      maidens: num(b.m),
      runs: num(b.r),
      wickets: num(b.w),
      noBalls: num(b.nb),
      wides: num(b.wd),
      economy: num(b.eco),
    })),
    // Fielding is data the old Angular app never surfaced.
    fielding: (inn.catching || [])
      .map((c) => ({
        name: c.catcher?.name || '—',
        id: c.catcher?.id || null,
        catches: num(c.catch),
        stumpings: num(c.stumped),
        runOuts: num(c.runout),
      }))
      .filter((f) => f.catches || f.stumpings || f.runOuts),
  }
}

/* ------------------------------------------------------------ endpoints */

/**
 * Measured against the live provider on 2026-12-02:
 *   currentMatches -> recently FINISHED matches (25/25 complete)
 *   matches        -> UPCOMING fixtures        (25/25 "Match not started")
 *
 * Neither endpoint is "the live one", and in-play matches can surface in
 * either. So both are merged and every view derives from the match state,
 * which keeps working whichever endpoint a given match appears in.
 */
async function getMergedMatches() {
  const [recent, upcoming] = await Promise.all([
    request('currentMatches', { ttl: TTL.live, fixture: 'currentMatches' }),
    request('matches', { ttl: TTL.list, fixture: 'matches' }),
  ])

  const seen = new Set()
  const data = []
  for (const row of [...(recent.data || []), ...(upcoming.data || [])]) {
    if (!row?.id || seen.has(row.id)) continue
    seen.add(row.id)
    data.push(normaliseMatch(row))
  }

  return {
    data,
    source: recent.source === 'live' && upcoming.source === 'live' ? 'live' : recent.source,
    warning: recent.warning || upcoming.warning,
  }
}

/** Matches actually in play right now. */
export async function getLiveMatches() {
  const { data, ...meta } = await getMergedMatches()
  return { data: data.filter((m) => m.state === 'live'), ...meta }
}

/** Every match in the provider's window, recent and upcoming. */
export async function getMatches() {
  return getMergedMatches()
}

/** Upcoming matches only. */
export async function getFixtures() {
  const { data, ...meta } = await getMergedMatches()
  return { data: data.filter((m) => m.state === 'upcoming'), ...meta }
}

/** Finished matches only. */
export async function getResults() {
  const { data, ...meta } = await getMergedMatches()
  return { data: data.filter((m) => m.state === 'complete'), ...meta }
}

/** All series, for the browse view. */
export async function getSeries() {
  const { data, ...meta } = await request('series', { ttl: TTL.list, fixture: 'series' })
  return { data: (data || []).map(normaliseSeries), ...meta }
}

/** One series plus its fixtures and results. */
export async function getSeriesInfo(id) {
  const { data, ...meta } = await request('series_info', {
    params: { id },
    ttl: TTL.detail,
    fixture: 'series_info',
  })
  return {
    data: {
      info: normaliseSeries(data?.info || {}),
      matches: (data?.matchList || []).map(normaliseMatch),
    },
    ...meta,
  }
}

/** Match header without the scorecard. */
export async function getMatchInfo(id) {
  const { data, ...meta } = await request('match_info', {
    params: { id },
    ttl: TTL.live,
    fixture: 'match_info',
  })
  return { data: normaliseMatch(data || {}), ...meta }
}

/**
 * Full scorecard: match header plus per-innings batting, bowling and fielding.
 *
 * Most matches on the free tier have no scorecard — the provider answers
 * `status: "failure"` with "Scorecard <id> not found". That is an ordinary
 * outcome, not an error, so fall back to the match header and let the view
 * show an honest empty state instead of an error screen.
 */
export async function getMatchScorecard(id) {
  try {
    const { data, ...meta } = await request('match_scorecard', {
      params: { id },
      ttl: TTL.live,
      fixture: 'match_scorecard',
    })
    return {
      data: {
        match: normaliseMatch(data || {}),
        innings: (data?.scorecard || []).map(normaliseInnings),
      },
      ...meta,
    }
  } catch (err) {
    if (!/not found|no scorecard|unavailable/i.test(err.message || '')) throw err
    const { data, ...meta } = await getMatchInfo(id)
    return { data: { match: data, innings: [] }, ...meta }
  }
}
