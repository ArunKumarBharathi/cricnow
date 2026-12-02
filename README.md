# CricNow

Live cricket scores, series, fixtures, results and full scorecards.

**[cricnow.web.app](https://cricnow.web.app)** · public, read-only, no sign-in.

---

## Features

- Live match dashboard with scores, run rates and innings comparison
- Series browser, filterable by format
- Fixtures and results with search
- Full scorecards — batting, bowling, fielding, extras breakdown
- Light and dark themes, remembered per visitor
- Runs without an API key by falling back to bundled sample data

## Tech

Vite 7 · React 19 (plain JS) · React Router 7 · Firebase Hosting

No UI framework, no state library, no backend.

---

## Getting started

```bash
npm install
cp .env.example .env     # add your CricAPI key
npm run dev              # http://localhost:5173
```

The app runs without a key using bundled sample data, so you can work on the
UI immediately.

| Script | Description |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |

## Configuration

`.env` (git-ignored):

```ini
VITE_CRICAPI_KEY=your_key_here
VITE_USE_FIXTURES=false
```

| Variable | Description |
| --- | --- |
| `VITE_CRICAPI_KEY` | Free key from [cricapi.com](https://cricapi.com) — 100 requests/day, no card |
| `VITE_USE_FIXTURES` | `true` serves bundled sample data instead of calling the API |

Vite reads `.env` at startup, so restart the dev server after changing it.
The footer shows which mode is active: `12/100 REQUESTS TODAY` when live,
`SAMPLE DATA` otherwise.

> `VITE_*` values are inlined into the client bundle at build time, so the key
> is visible in the deployed site. It is free, read-only and rate-limited, so
> this is acceptable here; a proxy would be the fix if that changes.

---

## Routes

| Route | View |
| --- | --- |
| `/` | Dashboard — live match, fixtures, results, series |
| `/series` | All series, filterable by format |
| `/series/:id` | Series fixtures and results |
| `/fixtures` | Upcoming matches, searchable |
| `/results` | Completed matches, searchable |
| `/match/:id` | Match details and full scorecard |

## Project structure

```
src/
  api/
    cricket.js      provider adapter — the only module aware of CricAPI
    http.js         fetching, caching, quota, fallback
    fixtures/       bundled sample responses
  hooks/            data fetching, theme
  routes/           one component per route
  components/       presentational components
  styles/           design tokens and global styles
  utils/            formatting and filtering
```

Changing provider means rewriting the `normalise*` helpers in
`src/api/cricket.js`. Components consume app-shaped objects rather than raw
API responses, so nothing else changes.

## Data layer

The free tier allows 100 requests/day, so the client is built to stay within
it and to degrade rather than break:

- Requests are de-duplicated and cached per session — 60s for live scores,
  5–10 minutes for lists
- A failed endpoint is skipped for 60s instead of retried on every navigation
- Resolution order is `fresh cache → live API → stale cache → sample data`,
  with a notice shown whenever the data is not live

A first page load costs 3 requests; a full browse costs about 5.

---

## Deployment

Firebase Hosting, deployed automatically from `main`.

```bash
npm run build
npx firebase-tools deploy --only hosting:cricnow
```

`firebase.json` defines a single hosting target serving `dist`, with an SPA
rewrite for deep links and long-lived caching for hashed assets.

CI builds and audits every push and pull request, then deploys `main`. Two
repository secrets are required:

| Secret | Purpose |
| --- | --- |
| `VITE_CRICAPI_KEY` | Needed at build time, or the deployed site serves sample data |
| `FIREBASE_SERVICE_ACCOUNT` | Service account JSON from the Firebase console |

---

## Migrated from Angular

This replaces an Angular 12 app that sat behind a Firebase Auth login. The
rewrite removed authentication entirely, along with the Firebase SDK, Angular
Material, Bootstrap, jQuery, slick-carousel and ng2-search-filter.

The original data source stopped updating in September 2024, so the app moved
to CricAPI. A few fields the previous provider returned are unavailable and
are no longer shown: match officials, fall of wickets, yet-to-bat, and bowler
dot balls. CricAPI provides structured extras, run rate, toss details and
fielding statistics in their place.
