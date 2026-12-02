/** Display helpers. Kept separate so components stay about layout. */

const FORMAT_LABELS = { t20: 'T20', odi: 'ODI', test: 'Test', t10: 'T10', '100': 'The Hundred' }

export const formatLabel = (f) => FORMAT_LABELS[String(f).toLowerCase()] || String(f || '').toUpperCase()

/** "9 Dec 2026" — the old app used Angular's `date:'longDate'`. */
export function longDate(value) {
  if (!value) return 'Date TBC'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function shortDate(value) {
  if (!value) return 'TBC'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

export function timeOfDay(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

/** "4.3" stays "4.3"; "20" stays "20" — overs are not decimals. */
export const overs = (o) => (o === null || o === undefined ? '—' : String(o))

/** "201/6" or "201" when all out is not meaningful. */
export const scoreLine = (runs, wickets) =>
  wickets >= 10 ? `${runs}` : `${runs}/${wickets}`

export const year = (value) => {
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? '—' : String(d.getFullYear())
}

/**
 * Tiny case-insensitive substring filter — replaces ng2-search-filter.
 * Matches if any of the given fields contains the term.
 */
export function filterBy(items, term, fields) {
  const q = term.trim().toLowerCase()
  if (!q) return items
  return items.filter((item) =>
    fields.some((f) => {
      const v = typeof f === 'function' ? f(item) : item[f]
      return String(v ?? '').toLowerCase().includes(q)
    }),
  )
}
