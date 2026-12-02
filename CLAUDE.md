# CricNow — rewrite as React, remove login, modernise UI

## Context

This is an Angular 12.1.1 cricket scorecard app (live scores, series,
fixtures, match details) currently gated behind Firebase Auth (Google,
Facebook, phone sign-in). The Firebase project backing it is named
"mygym-8a504" — a leftover from an unrelated earlier project, never
actually used for cricket data. Read all existing files first (especially
app-routing.module.ts, the login components, the guards, and whatever
service currently calls the cricket API) before writing anything, so the
rewrite preserves every real feature and drops only what's being
intentionally removed below.

## Goal

1. Rewrite as a Vite + React app (plain JS, not TypeScript — keep it simple,
   matching the rest of my portfolio's projects).
2. Remove authentication entirely. No login, no guards, no Firebase Auth,
   no Google/Facebook/phone sign-in. The app is public and read-only — it
   opens straight to live scores, with no sign-in wall anywhere.
3. Drop Firebase and @angular/fire completely — there is no longer any
   reason to depend on the "mygym-8a504" project. This becomes a pure
   client-side SPA that calls a cricket data API directly.
4. Give it a modern, sleek dark UI matching my portfolio's design system
   (tokens below) — same "lit" glow style used elsewhere, not flat Bootstrap
   cards.
5. Deploy as a static site. Firebase Hosting currently has two duplicate
   targets ("cric" and "cricnow") pointing at the same dist folder — consolidate
   to one target, renamed cleanly, or move hosting to Netlify to match the
   rest of my portfolio apps. Your call, but don't carry the duplicate
   forward.

## Cricket data API

Currently using RapidAPI's Cricket Live Data (sportcontentapi). Build the
data-fetching layer as a single isolated module (e.g. `src/api/cricket.js`)
with clearly separated functions — getLiveMatches(), getSeries(),
getMatchScorecard(id), getFixtures() — so the underlying provider can be
swapped without touching any component.

Try cricketdata.org (CricAPI) as the primary provider first — it has a free
lifetime tier (100 requests/day, no card needed) with endpoints that map
directly onto this app's needs:
- `currentMatches` → live scores / home view
- `match_scorecard` → match details page
- `match_info` / `matches` → fixtures and series data

Sign up at cricapi.com for a key. If it doesn't cover something the RapidAPI
one did, fall back to the existing RapidAPI key/endpoint for that piece —
don't block the whole rewrite on one provider covering 100% of features.
Put whichever API key(s) are used in a `.env` file (Vite: `VITE_*` prefix),
never hardcoded in source, and add `.env` to `.gitignore`.

## Preserve (feature parity, no login required)

- Live match list / home view
- Series browsing
- Fixtures and results
- Match details / full scorecard view
- Whatever the resolvers (ScoreCardResolveService, SeriesResolveService,
  FixResultService) currently fetch before rendering — replicate that
  loading-then-render behavior with React (fetch-on-mount or a simple
  loading state), it doesn't need to literally be an Angular resolver
  pattern.

## Remove entirely

- Login component, phone-sign-in component, auth guard (the "AuthGaurdGuard"
  — note the typo in the original, don't carry the typo forward)
- Firebase, @angular/fire, and any reference to the mygym-8a504 project
- jQuery, Bootstrap, ng-bootstrap, bootstrap-icons, slick-carousel,
  ngx-slick-carousel, ng2-search-filter — all replaced by the new design
  system below and small custom React components (a plain CSS scroll-snap
  strip instead of slick-carousel if a carousel is still needed anywhere;
  a tiny custom filter function instead of ng2-search-filter)
- Angular Material

## Design system to match (same family as my other portfolio apps)

Fonts (Google Fonts):
- Headings/UI: Archivo (variable wdth/wght axis), weight ~700,
  letter-spacing about -0.03em
- Small labels/mono/HUD-style text (scores, overs, stats): Spline Sans Mono

Colors — CricNow's accent across my portfolio is lime green, not the rose
used on Snakeyy or the mint/cyan used elsewhere. Keep lime as this app's
signature color:
```css
:root {
  --void: #06090E;
  --panel: #0C121B;
  --panel-2: #101823;
  --edge: rgba(146,186,196,.15);
  --hair: rgba(146,186,196,.11);
  --text: #E9EFF7;
  --dim: #9BB2BC;
  --faint: #6C8490;

  --lime: #A9E05A;   /* this app's accent — live scores, active match, CTA */
  --rose: #FF7D94;   /* reserve, don't lead with this — it's Snakeyy's color */
  --mint: #45E0A8;
  --cyan: #5CC8FF;
}
```
Visual register: the "lit" style — soft glow behind live-score elements,
gradient fills on run/over charts if you add any, small mono captions for
metadata (overs, run rate, venue), rounded-corner panel chrome, HUD-style
score readouts rather than plain Bootstrap table rows. A "LIVE" badge on
in-progress matches should pulse gently using the lime accent with a glow,
similar to a recording/live indicator.

## What to leave alone

- Don't add any new auth, accounts, or backend beyond the cricket data API
  itself.
- Don't reintroduce jQuery or any DOM-manipulation library — React owns the
  DOM.
- Don't over-engineer state management — React Query (or plain
  fetch + useState/useEffect, your call) is plenty for this size of app;
  no Redux needed.

## Workflow

Read all existing files first so you understand current routes and data
shapes exactly. Propose the component breakdown (e.g. LiveMatches,
SeriesList, SeriesDetail, Fixtures, MatchDetails/Scorecard) and confirm the
API provider choice before writing code. Run the dev server and actually
check live data renders and navigation works before calling it done.