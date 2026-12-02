# CricNow

Live cricket scores, series, fixtures, results and full scorecards.
A public, read-only, client-side SPA — no sign-in, no backend.

**Vite + React** (plain JS), deployed as a static site to
**https://cricnow.web.app** on Firebase Hosting.

---

## Quick start

```bash
npm install
cp .env.example .env     # paste your CricAPI key into .env
npm run dev              # http://localhost:5173
```

The app runs **without a key** on bundled sample data, so you can work on the
UI immediately. Add a key when you want real matches.

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server with HMR |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the built `dist/` locally |

---

## What CricAPI needs to work

Four things, in order:

**1. Get a key.** Sign up at **https://cricapi.com** with an email address.
No credit card. The Lifetime Free plan gives **100 requests/day** with
"Access to ALL API", which includes `match_scorecard`. Your key is on the
member-area dashboard.

**2. Put it in `.env`** (git-ignored — never commit it):

```ini
VITE_CRICAPI_KEY=paste_your_key_here
VITE_USE_FIXTURES=false
```

**3. Restart the dev server.** Vite reads `.env` at startup only, so a running
`npm run dev` will not pick up a new key.

**4. For the deployed site, add the key to CI as well.** `VITE_*` values are
inlined into the bundle at build time, so GitHub Actions needs its own copy —
see *Deployment* below. Without it, the deployed site builds fine but serves
sample data.

### Checking it worked

The footer tells you which mode you are in:

- **`SAMPLE DATA`** — no key, or `VITE_USE_FIXTURES=true`.
- **`12/100 REQUESTS TODAY`** — live, with the quota CricAPI reports on every
  response.

A banner also appears at the top of each page whenever the data is not live.

### Things that commonly go wrong

| Symptom | Cause |
| --- | --- |
| Still says `SAMPLE DATA` | Dev server not restarted, or `VITE_USE_FIXTURES` is still `true` |
| "Invalid API Key" notice | Key copied with whitespace, or the wrong field from the dashboard |
| Everything empty mid-session | Daily quota spent — the app falls back to cache, then sample data |
| Deployed site shows sample data | `VITE_CRICAPI_KEY` missing from GitHub Actions secrets |

### Quota

100/day is tight for a public URL, so the app is built to degrade rather than
break. `request()` resolves in this order:

```
fresh cache  →  live API  →  stale cache  →  bundled sample data
```

Responses are cached in `sessionStorage` (60s for live scores, 5–10min for
everything else). Anything other than a live response sets a warning that the
UI displays, so the numbers are never silently wrong.

If you outgrow the free tier, paid plans start at $5.99/mo for 2,000/day.

---

## Routes

| Route | View |
| --- | --- |
| `/` | Bento dashboard — featured live match, live count, fixtures, results, series |
| `/series` | All series, filterable by format |
| `/series/:id` | One series — fixtures / results tabs |
| `/fixtures` | Upcoming matches, searchable |
| `/results` | Completed matches, searchable |
| `/match/:id` | Match details + full scorecard |

---

## Architecture

```
src/
  api/
    cricket.js      the only module that knows the provider
    http.js         fetch, caching, quota, graceful degradation
    fixtures.js     sample-data resolver (honours :id like the real API)
    fixtures/*.json bundled sample responses
  hooks/useCricket.js   fetch-on-mount + loading/error state
  routes/           one component per route
  components/       presentational pieces
  styles/tokens.css design tokens
  utils/format.js   dates, scores, search filter
```

**Swapping provider** — rewrite the `normalise*` helpers in
`src/api/cricket.js`. Components consume app-shaped objects
(`match.innings[].runs`, not `score[].r`), so nothing else changes.

**Sample data resolves by id.** `fixtures.js` composes detail responses from
the same lists the index pages render, so clicking the fifth series really
opens the fifth series. Returning one fixed sample regardless of `id` makes a
keyless app look broken rather than merely unconfigured.

### Provider endpoints

| Function | Endpoint |
| --- | --- |
| `getLiveMatches()` | `currentMatches` |
| `getMatches()` / `getFixtures()` / `getResults()` | `matches` |
| `getSeries()` | `series` |
| `getSeriesInfo(id)` | `series_info` |
| `getMatchInfo(id)` | `match_info` |
| `getMatchScorecard(id)` | `match_scorecard` |

CricAPI sends `Access-Control-Allow-Origin: *`, so the browser calls it
directly — no proxy needed.

**Not available from this provider**, and therefore not shown: match officials
(umpires, referee), fall of wickets, yet-to-bat, and bowler dot-balls / 4s /
6s conceded. The Angular version displayed these. In their place CricAPI gives
structured extras (b / lb / w / nb / p), run rate, toss winner and choice, and
fielding (catches, stumpings, run-outs) — which the old version never showed.

> The API key ships in the client bundle, which is unavoidable for a SPA that
> calls the provider directly. It is a free, read-only, rate-limited key, so
> the exposure is acceptable. If that changes, put a proxy in front of it —
> only `src/api/http.js` would need to change.

---

## Deployment

Firebase Hosting, to **https://cricnow.web.app**.

```bash
npm run build
npx firebase-tools deploy --only hosting:cricnow
```

`firebase.json` declares one target (`cricnow`) serving `dist`, with the SPA
rewrite that makes deep links like `/match/:id` work on a hard refresh, plus
immutable caching for hashed assets and `no-cache` for `index.html`.

The previous config had **two** targets (`cric` and `cricnow`) pointing at the
same folder; only `cricnow` remains.

### Before the first push

1. **Create the two GitHub secrets** (below) — without `VITE_CRICAPI_KEY` the
   deployed site builds fine but serves sample data.
2. **Confirm the Hosting site exists.** `cricnow.web.app` must already be a
   site in the `mygym-8a504` project (Firebase console → Hosting). If it was
   deleted, recreate it with exactly the id `cricnow`.
3. **Check nothing secret is staged**: `git status --short` should never list
   `.env`. It is git-ignored; `.env.example` is the committed blank template.
4. **Build once locally**: `npm run build` must pass, and `npm audit` should
   report 0 vulnerabilities.

### Automated deploys

`.github/workflows/main.yml` builds and audits every push and PR, and deploys
`main` to the live channel. Two repository secrets are required
(*Settings → Secrets and variables → Actions*):

| Secret | How to get it |
| --- | --- |
| `VITE_CRICAPI_KEY` | Your cricapi.com key — needed at **build** time |
| `FIREBASE_SERVICE_ACCOUNT` | Firebase console → Project settings → Service accounts → *Generate new private key*; paste the whole JSON |

### A note on the Firebase project

The `cricnow` Hosting site lives under the Firebase project **`mygym-8a504`**,
a leftover name from an unrelated project. `cricnow.web.app` cannot be served
without referencing it, so `.firebaserc` still names it — but **only** for
hosting. No Firebase SDK, Auth, Firestore or Realtime Database is used
anywhere in the app; `database.rules.json` is gone.

To drop the name entirely you would create a fresh Firebase project and move
the `cricnow` site to it. That requires releasing the site name from the old
project first, which briefly takes the URL offline — worth doing deliberately,
not as part of this rewrite.

---

## Design

Shares a design system with [Snakeyy](https://snakeyy.web.app). Surfaces,
inks, radii, type axes and the elevation recipes in `src/styles/tokens.css`
are that app's values verbatim, so the portfolio reads as one family. Only the
accent differs — Snakeyy leads with rose, CricNow leads with periwinkle:

| Role | Snakeyy | CricNow |
| --- | --- | --- |
| main | `--snake-head` `#FF7D94` | `--peri` `#9BA9FF` |
| deep | `--snake-tail` `#B8415C` | `--peri-deep` `#5B6AD0` |
| core | `--snake-core` `#FFD7DF` | `--peri-core` `#E4E8FF` |

```css
--void:   #06090E   --panel:  #0C121B   --panel-2: #101823
--text:   #E9EFF7   --dim:    #9BB2BC   --faint:   #6C8490
--peri:   #9BA9FF   /* live, active, CTA */
```

Shared recipes, reused rather than re-invented:

```css
/* panel: sheen over a 170deg fill, lit top edge, deep drop */
background: var(--sheen), var(--panel-fill);
box-shadow: 0 24px 50px -26px rgba(0,0,0,.9), inset 0 1px rgba(255,255,255,.04);

/* headline wash */
background: linear-gradient(100deg, var(--text) 10%, var(--peri) 96%);
```

Type is **Archivo** (variable `wdth 75..125, wght 400..800`) and **Spline Sans
Mono** for scores, overs and HUD captions on the system's `.16–.22em` tracking
ladder.

**Only one hue carries meaning.** LIVE is periwinkle; UPCOMING and RESULT are
told apart by their label and border weight, not a second colour. That is
deliberate: an earlier scheme paired azure with violet, which measured
**CVD ΔE 5.2 (deutan)** — below even the floor, meaning a deuteranopic viewer
could not have distinguished LIVE from UPCOMING. Using a single accent removes
the problem rather than mitigating it.

Text inks are set against APCA contrast on `--panel`: `--text` Lc 96, `--dim`
Lc 60, `--peri` Lc 58 (8.5:1). `--faint` measures Lc 34, so it is used only
for decorative labels; anything that must be read uses `--dim`.

**Layout** is a bento grid — a 6-column mosaic that collapses to 4 columns at
760px and 1 column on phones. The lead tile is the match itself (live, else
the next fixture, else the latest result), never marketing copy.

Two inline visualisations encode magnitude by **length** with a constant fill,
since colour is not carrying the value: innings-total comparison bars in the
match hero, and a per-batter contribution bar in the batting table. Single
hue, shared baseline, each bar labelled by name so identity never depends on
colour.

**Light mode** ships as an opt-in toggle in the header. The initial theme is
the viewer's stored choice, else their OS preference, else dark; it is applied
by an inline script in `index.html` before first paint so there is no flash.
Light values are solved against APCA on the white panel (text Lc 104, dim
Lc 83, peri Lc 79 / 5.8:1).

Motion respects `prefers-reduced-motion`.

---

## What was removed from the Angular version

Verified against the Angular 12 source in git history, not from memory.

### Removed on purpose

| Feature | Where it lived |
| --- | --- |
| Email + password sign-in | `login.component` |
| Email + password sign-up | `LoginService.signUp()` |
| Google sign-in | `LoginService.googleLogin()` |
| Facebook sign-in | `LoginService.fbLogin()` |
| Twitter sign-in | `LoginService.twitterLogin()` — wired up but no button in the UI |
| Phone / OTP sign-in with reCAPTCHA | `phone-sign-in.component` + `WindowService` |
| Sign out | `LoginService.logout()`, navbar dropdown |
| Route protection on every page | `AuthGaurdGuard` (guarded `/`, `/home`, `/series`, `/series/:id`, `/match/:id`, `/fixResult/:id`) |
| Login error modal | `ErrorModalComponent` + `ErrorModalDirective` — used only by the login screen, so it went with it |
| RapidAPI header injection | `HttpConfigInterceptorService` (hardcoded the key into every request) |

Also dropped: Firebase SDK and AngularFire (Auth, Database, Storage,
Firestore), Angular Material, Bootstrap, ng-bootstrap, bootstrap-icons,
jQuery, slick-carousel/ngx-slick-carousel, ng2-search-filter, and Karma/Jasmine
specs (every `.spec.ts` was still the untouched CLI stub).

### Lost because the new provider has no equivalent

Not a design choice — CricAPI simply does not return these:

| Gone | Was shown in |
| --- | --- |
| Umpires, TV umpire, reserve umpire, match referee | Match Details table (4 rows) |
| Fall of wickets | Scorecard footer |
| Yet to bat | Scorecard footer |
| Bowler dot balls, 4s and 6s conceded | Bowling table (`0s`, `4s`, `6s` columns) |
| Series **Season** and **Status** columns | Series table |
| Granular series types — "T20 International" vs "T20 Leagues", "List-A", "First Class" | Series sidebar; the old provider grouped series by type. Format tabs are now derived from each series' own per-format match counts, so only Test / ODI / T20 remain |

In exchange CricAPI provides things the Angular version never showed:
structured extras (b / lb / w / nb / p instead of one string), run rate, toss
winner and choice, and fielding (catches, stumpings, run-outs).

### Changed rather than removed

- The home page no longer hardcodes IPL series id `833`; it shows whatever is
  actually live, with the next fixture or latest result as a fallback.
- `/fixResult/fixtures` and `/fixResult/results` became two real routes,
  `/fixtures` and `/results`.
- Angular resolvers (`ScoreCardResolveService`, `SeriesResolveService`,
  `FixResultService`) blocked navigation until data arrived. The React version
  renders immediately and shows a loading state, which is better behaviour.

---

## History

This replaces an Angular 12 app gated behind Firebase Auth and backed by a
Firebase project left over from an unrelated one. Authentication, the Firebase
SDK, jQuery, Bootstrap, Angular Material, slick-carousel and ng2-search-filter
are all gone; the carousel is CSS scroll-snap and the search filter is a
ten-line function.

Its previous data source (RapidAPI `cricket-live-data`) stopped updating in
September 2024 — `/fixtures` returns an empty array and `/results` is frozen —
which is why the provider changed.
