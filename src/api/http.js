/**
 * Transport for the cricket provider: caching, quota tracking and graceful
 * degradation. Nothing in here knows what a match or a series is — that
 * mapping lives in cricket.js, so swapping providers only touches that file.
 */

import { loadFixture } from './fixtures.js'

const BASE = 'https://api.cricapi.com/v1'
const KEY = (import.meta.env.VITE_CRICAPI_KEY || '').trim()
const FORCE_FIXTURES = import.meta.env.VITE_USE_FIXTURES === 'true'

/** With no key configured there is nothing to call, so sample data is the only option. */
export const usingFixtures = FORCE_FIXTURES || !KEY

/**
 * Live quota, read straight off `info` in each response. CricAPI reports
 * hitsToday/hitsLimit on every call, which is what the footer badge shows.
 */
export const quota = { hitsToday: null, hitsLimit: null, exhausted: false }

const quotaListeners = new Set()
export function onQuotaChange(fn) {
  quotaListeners.add(fn)
  return () => quotaListeners.delete(fn)
}
function publishQuota() {
  quotaListeners.forEach((fn) => fn({ ...quota }))
}

/* ----------------------------------------------------------------- cache */

const memory = new Map()
const SS_PREFIX = 'cricnow:'

/**
 * Requests already in flight, keyed the same way as the cache.
 *
 * Without this, concurrent callers each miss the cache and fire their own
 * request: Home asks for live matches and all matches at the same moment, and
 * both resolve through the same two endpoints. On a 100-hits/day tier that
 * doubled every page load. React's StrictMode double-invoke in development
 * had the same effect.
 */
const inflight = new Map()

/**
 * Endpoints that just failed hard, and when to stop skipping them.
 *
 * CricAPI answers "Blocked for 15 minutes" if you request too fast. Retrying
 * on every navigation makes that worse and burns the daily quota, so a failed
 * endpoint is left alone briefly and served from cache or sample data.
 */
const cooldown = new Map()
const COOLDOWN_MS = 60_000

function cacheRead(key) {
  const hit = memory.get(key)
  if (hit) return hit
  try {
    const raw = sessionStorage.getItem(SS_PREFIX + key)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    memory.set(key, parsed)
    return parsed
  } catch {
    // Private mode or blocked storage — memory cache alone is fine.
    return null
  }
}

function cacheWrite(key, payload) {
  const entry = { at: Date.now(), payload }
  memory.set(key, entry)
  try {
    sessionStorage.setItem(SS_PREFIX + key, JSON.stringify(entry))
  } catch {
    // Quota or private mode: non-fatal, we still have the memory cache.
  }
}

const isFresh = (entry, ttl) => entry && Date.now() - entry.at < ttl

/* --------------------------------------------------------------- loading */

async function callApi(endpoint, params) {
  const url = new URL(`${BASE}/${endpoint}`)
  url.searchParams.set('apikey', KEY)
  url.searchParams.set('offset', '0')
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v)
  }

  const res = await fetch(url, { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`Provider returned HTTP ${res.status}`)

  const body = await res.json()

  if (body.info) {
    quota.hitsToday = body.info.hitsToday ?? quota.hitsToday
    quota.hitsLimit = body.info.hitsLimit ?? quota.hitsLimit
    publishQuota()
  }

  // CricAPI answers 200 with status:"failure" for bad keys and spent quota.
  if (body.status === 'failure') {
    const reason = body.reason || 'Provider rejected the request'
    if (/limit|exceed|quota|hits/i.test(reason)) {
      quota.exhausted = true
      publishQuota()
    }
    throw new Error(reason)
  }

  return body.data
}

/**
 * Fetch `endpoint`, preferring fresh cache and degrading rather than failing.
 *
 * Order: fresh cache -> live API -> stale cache -> bundled sample data.
 * Returns { data, source, staleAt, warning } so the UI can be honest about
 * where the numbers came from.
 *
 * @param {string} endpoint  CricAPI path segment, e.g. "currentMatches"
 * @param {object} [options]
 * @param {object} [options.params]   extra query params (e.g. { id })
 * @param {number} [options.ttl]      cache lifetime in ms
 * @param {string} [options.fixture]  sample file in ./fixtures to fall back to
 */
export async function request(endpoint, { params = {}, ttl = 60_000, fixture } = {}) {
  const key = `${endpoint}:${JSON.stringify(params)}`
  const cached = cacheRead(key)

  if (isFresh(cached, ttl)) {
    return { data: cached.payload, source: 'cache', staleAt: cached.at }
  }

  // Join an identical request that is already running rather than duplicating it.
  const pending = inflight.get(key)
  if (pending) return pending

  const until = cooldown.get(key)
  if (until && Date.now() < until) {
    const left = Math.ceil((until - Date.now()) / 1000)
    return degrade(endpoint, { params, fixture, cached }, `Provider temporarily unavailable; retrying in ${left}s.`)
  }

  const run = resolve(endpoint, { params, ttl, fixture, key, cached })
  inflight.set(key, run)
  try {
    return await run
  } finally {
    inflight.delete(key)
  }
}

/** The actual resolution chain, wrapped by `request`'s de-duplication. */
async function resolve(endpoint, { params, fixture, key, cached }) {

  if (usingFixtures) {
    const data = await loadFixture(fixture || endpoint, params)
    return {
      data,
      source: 'fixture',
      warning: KEY
        ? 'Showing bundled sample data (VITE_USE_FIXTURES=true).'
        : 'No API key configured — showing bundled sample data.',
    }
  }

  try {
    const data = await callApi(endpoint, params)
    cacheWrite(key, data)
    cooldown.delete(key)
    return { data, source: 'live' }
  } catch (err) {
    cooldown.set(key, Date.now() + COOLDOWN_MS)
    return degrade(endpoint, { params, fixture, cached }, null, err)
  }
}

/**
 * Best available answer when the live call is not an option: the last cached
 * copy, else bundled sample data, else rethrow so the view can show an error.
 */
async function degrade(endpoint, { params, fixture, cached }, note, err) {
  const why = note || `Live update failed (${err.message}).`

  // Anything cached beats an error screen, even if it is past its TTL.
  if (cached) {
    return {
      data: cached.payload,
      source: 'stale',
      staleAt: cached.at,
      warning: `${why} Showing the last data we fetched.`,
    }
  }

  if (fixture) {
    try {
      return {
        data: await loadFixture(fixture, params),
        source: 'fixture',
        warning: `${why} Showing bundled sample data.`,
      }
    } catch {
      // No sample for this endpoint — fall through to the real error.
    }
  }

  throw err || new Error(why)
}
