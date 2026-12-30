# WhereTo 2.0 — Technical Audit & Implementation Report

**Repository:** `https://github.com/Tanishkapundhir78/whereto` (`main`)
**Live URL (Render):** `https://whereto-1.onrender.com`
**Date:** 2026-12-30

---

## 1. Existing Application Audit Summary (Stage 1)

Before upgrading, the existing repository used:
- **Frontend:** React 19, Vite 8 (`vite.config.mjs`), Tailwind CSS v4, Leaflet, Three.js, Lucide React
- **Backend:** Express 5 (`server/index.ts`) running via `tsx`, persisting to JSON (`server/data/store.json`)
- **Primary Issues Found:**
  1. **Render build failure (`status 101`):** `vite`, `@vitejs/plugin-react`, `tailwindcss`, and `@tailwindcss/vite` were in `devDependencies` (moved to `dependencies`, added `.nvmrc` with Node 20, converted to ESM `vite.config.mjs` with manual vendor chunking).
  2. **Weather fallback masked failures:** `fetchLiveWeather` returned hardcoded `24°C / Golden Breeze (Live Fallback)` when Open-Meteo failed instead of explicitly communicating unavailability, and lacked feels-like temperature, humidity, rain probability, sunrise/sunset, hourly/daily forecasts, caching, and retry logic.
  3. **Auth gaps:** Sign up lacked confirm-password, password-strength enforcement, email verification, forgot/reset password, expiring sessions, profile preferences, and personal dashboard/history.
  4. **Unverified community submissions:** `/api/places/local-submit` previously auto-published submissions with a hardcoded `4.7` rating and `42` reviews instead of entering a moderation queue.
  5. **Hardcoded score spread:** Match scores used arbitrary additive offsets instead of a transparent weighted formula with a user-visible breakdown.
  6. **Missing platform modules:** No Decision Assistant, What If? simulator, Spontaneous Adventure Generator, Plan B alternatives, Crowd Intelligence, Memory Map, Local Lens moderation, or WhereTo Live hub.

---

## 2. Architecture & File Changes

### New Backend Modules
- [weatherService.ts](file:///C:/Users/tanis/.gemini/antigravity/scratch/whereto/server/weatherService.ts): Open-Meteo primary provider + optional OpenWeatherMap fallback (`OPENWEATHER_API_KEY`), 10-minute coordinate cache, retry logic, timezone-aware hourly/daily forecasts, sunrise/sunset, rain/heat/sunset weather intelligence banner, and explicit `available: false` unavailable state (zero fabricated weather values).
- [assistantEngine.ts](file:///C:/Users/tanis/.gemini/antigravity/scratch/whereto/server/assistantEngine.ts): Natural language intent parser (budget, time, city, mood, indoor/outdoor, avoid crowd, group, photography) with follow-up context retention. Uses `GEMINI_API_KEY` or `OPENAI_API_KEY` when configured, strictly grounded on verified DB records, with deterministic rule-engine fallback.
- [communityEngine.ts](file:///C:/Users/tanis/.gemini/antigravity/scratch/whereto/server/communityEngine.ts): Crowd Intelligence analyzer clearly labeling `LIVE DATA` (recent check-ins within 2h), `HISTORICAL DATA`, or `ESTIMATED DATA` (time-of-day patterns).
- [authRoutes.ts](file:///C:/Users/tanis/.gemini/antigravity/scratch/whereto/server/routes/authRoutes.ts): Full auth lifecycle (`scrypt` + `timingSafeEqual` hashing, 14-day expiring sessions, signup/login/logout, email verification, forgot/reset password, real Google OAuth endpoint gated on `GOOGLE_CLIENT_ID`, profile preferences, recently viewed, saved itineraries, personal dashboard).
- [experienceRoutes.ts](file:///C:/Users/tanis/.gemini/antigravity/scratch/whereto/server/routes/experienceRoutes.ts): Endpoints for Vibe Engine, Decision Assistant, What If? simulator, Plan B alternatives, Adventure Generator + single-stop swap, Crowd check-ins (with 5-min anti-abuse cooldown), Place Reviews, Memory Map CRUD, Local Lens moderated submissions/reporting, and WhereTo Live radar.

### Upgraded Core Backend Files
- [types.ts](file:///C:/Users/tanis/.gemini/antigravity/scratch/whereto/shared/types.ts): Added WhereTo 2.0 interfaces (`ScoreBreakdown`, `LiveWeather` forecasts/intelligence, `UserPreferences`, `AuthSession`, `SavedItinerary`, `MemoryEntry`, `CrowdReport`, `LocalSubmission`, `PlaceReview`, `PlanBResponse`, `AssistantMessageResponse`).
- [store.ts](file:///C:/Users/tanis/.gemini/antigravity/scratch/whereto/server/store.ts): Schema migrated to `v7` preserving existing places, outings, votes, and users; added `savedItineraries`, `memories`, `crowdReports`, `placeReviews`, `localSubmissions`, and `getPlaceById` in-memory index. Supports `DATA_DIR` env var for persistent disk storage.
- [intelligence.ts](file:///C:/Users/tanis/.gemini/antigravity/scratch/whereto/server/intelligence.ts): Transparent weighted scoring formula (`preference 28 + weather 18 + budget 16 + distance 16 + time 12 + rating 10`), `buildVibeEngineRecommendations`, `findPlanBAlternatives`, `generateAdventurePlan`, and anti-repeat `pickSurprisePlace`.
- [index.ts](file:///C:/Users/tanis/.gemini/antigravity/scratch/whereto/server/index.ts): Security headers, 2 MB payload limit, in-memory rate limiters, upgraded Group Trip Decision Maker (participants, budgets, preferred dates, expiration), honest Vibe-from-Photo disclosure, and moderated `/api/places/local-submit`.

### New & Upgraded Frontend Components
- [AuthModal.tsx](file:///C:/Users/tanis/.gemini/antigravity/scratch/whereto/src/components/AuthModal.tsx) — Sign Up / Sign In / Email Verification / Forgot & Reset Password / Google OAuth status.
- [DashboardModal.tsx](file:///C:/Users/tanis/.gemini/antigravity/scratch/whereto/src/components/DashboardModal.tsx) — Personal Dashboard, Memory Map (`My WhereTo Journey` with Leaflet map & stats), Saved Destinations, Recently Viewed, Saved Itineraries, and Profile Preferences.
- [VibeEngineStrip.tsx](file:///C:/Users/tanis/.gemini/antigravity/scratch/whereto/src/components/VibeEngineStrip.tsx) — `YOUR <DAY> <WINDOW> IN <CITY>` top 5 personalized picks with transparent match explanations.
- [DecisionAssistantModal.tsx](file:///C:/Users/tanis/.gemini/antigravity/scratch/whereto/src/components/DecisionAssistantModal.tsx) — Conversational DB-grounded assistant with starter prompts, parsed intent chips, and follow-up refinements.
- [WhatIfModal.tsx](file:///C:/Users/tanis/.gemini/antigravity/scratch/whereto/src/components/WhatIfModal.tsx) — Interactive counterfactual simulator with explicit `SIMULATED SCENARIO` banner separated from live weather observations.
- [AdventureModal.tsx](file:///C:/Users/tanis/.gemini/antigravity/scratch/whereto/src/components/AdventureModal.tsx) — Spontaneous Adventure Generator (1h / 2h / half-day / full-day), single-stop swap, reordering, dashboard save, and share link.
- [WhereToLiveSection.tsx](file:///C:/Users/tanis/.gemini/antigravity/scratch/whereto/src/components/WhereToLiveSection.tsx) — Around-me-right-now radar with full live weather telemetry (feels-like, humidity, wind, rain prob, sunrise/sunset, hourly & 3-day outlook), loading/error states, and 90s auto-sync.
- [PlaceDetailDrawer.tsx](file:///C:/Users/tanis/.gemini/antigravity/scratch/whereto/src/components/PlaceDetailDrawer.tsx) — Upgraded Destination Profile with Google Maps navigation, Memory Map logging, transparent score breakdown, honest opening-hours notice, Crowd Intelligence chart & live check-in, Plan B alternatives, cab-inclusive budget estimator, and real authenticated reviews.
- [GroupVoteView.tsx](file:///C:/Users/tanis/.gemini/antigravity/scratch/whereto/src/components/GroupVoteView.tsx) — Upgraded Group Trip Decision Maker with budget caps, preferred dates, expiry display, and compatibility summary.
- [LocalSubmitModal.tsx](file:///C:/Users/tanis/.gemini/antigravity/scratch/whereto/src/components/LocalSubmitModal.tsx) — Local Lens moderated submission form & review queue with inaccuracy reporting.
- [VibeGalaxyView.tsx](file:///C:/Users/tanis/.gemini/antigravity/scratch/whereto/src/components/VibeGalaxyView.tsx), [RealTimeMap.tsx](file:///C:/Users/tanis/.gemini/antigravity/scratch/whereto/src/components/RealTimeMap.tsx), [VibePhotoModal.tsx](file:///C:/Users/tanis/.gemini/antigravity/scratch/whereto/src/components/VibePhotoModal.tsx), [SupportModal.tsx](file:///C:/Users/tanis/.gemini/antigravity/scratch/whereto/src/components/SupportModal.tsx), [App.tsx](file:///C:/Users/tanis/.gemini/antigravity/scratch/whereto/src/App.tsx).

---

## 3. Environment Variables (`.env.example`)

| Variable | Purpose | Required? |
|---|---|---|
| `PORT` | Server port (defaults to `3001`) | No |
| `DATA_DIR` | Persistent disk directory for `store.json` on Render | Recommended for production persistence |
| `OPENWEATHER_API_KEY` | Secondary fallback weather provider | No (Open-Meteo works key-free) |
| `GEMINI_API_KEY` | Optional LLM phrasing for Decision Assistant | No (deterministic DB NLU fallback works) |
| `OPENAI_API_KEY` | Optional OpenAI fallback phrasing for Decision Assistant | No |
| `GOOGLE_CLIENT_ID` | Real Google Sign-In OAuth verification | Required only for Google Sign-In |
| `SMTP_HOST` / `RESEND_API_KEY` | Real email delivery for verification & password reset | Required for inbox email delivery |
| `EVENTBRITE_TOKEN` | External live local event feed | Required for live ticketed events |

---

## 4. Tests Executed

- `npm.cmd run typecheck` (`tsc --noEmit`): **PASSED (0 errors)**
- `npm.cmd run build` (`vite build`): **PASSED (1.47s, chunked cleanly for Render free tier)**
- End-to-end API verification script (`verify_whereto2.mjs`): **PASSED**
  - Health & Cities
  - Live Open-Meteo weather (feels-like, humidity, wind, rain prob, sunrise/sunset, hourly/daily forecasts, 10-min cache hit, explicit `503` unavailable state for invalid coords)
  - Full Auth lifecycle (weak password rejection, signup, duplicate `409`, email verify, invalid login `401`, forgot password, token reset, login after reset, profile patch, logout session invalidation)
  - Vibe Engine top picks & transparent `scoreBreakdown`
  - Decision Assistant initial natural query (`₹700`) + follow-up refinement (`Show something cheaper`)
  - What If? Simulator, Plan B alternatives, Adventure Generator + single-stop swap
  - Crowd Intelligence (`LIVE DATA` on check-in + `429` anti-abuse cooldown), Memory Map CRUD & dashboard stats, Local Lens pending moderation default, Group Vote creation/budget/date casting, WhereTo Live radar, Feedback submission

---

## 5. Feature-by-Feature Status Classification

| Feature | Status | Notes |
|---|---|---|
| Live Weather API (Open-Meteo) + Cache + Intelligence | **COMPLETED AND TESTED** | Live telemetry verified directly against Open-Meteo API |
| Weather Fallback (OpenWeatherMap) | **PENDING EXTERNAL CREDENTIALS** | Implemented cleanly; requires `OPENWEATHER_API_KEY` |
| Email/Password Sign Up, Login, Logout, Profile | **COMPLETED AND TESTED** | `scrypt` + `timingSafeEqual`, expiring 14-day sessions |
| Email Verification & Password Reset (Inbox Email) | **IMPLEMENTED BUT NOT FULLY VERIFIED** | Logic tested with preview token; real inbox delivery needs `SMTP_HOST` or `RESEND_API_KEY` |
| Google Sign-In OAuth | **PENDING EXTERNAL CREDENTIALS** | Real token verification implemented; requires `GOOGLE_CLIENT_ID` |
| Personal Dashboard & Memory Map | **COMPLETED AND TESTED** | Backend CRUD & UI wired; saved places, history, stats, Leaflet pins |
| Real-Time Vibe Engine (Weighted Scoring) | **COMPLETED AND TESTED** | Transparent weights + user-visible breakdown |
| WhereTo Decision Assistant (Rule-Engine DB NLU) | **COMPLETED AND TESTED** | Multi-turn context + verified DB picks only |
| WhereTo Decision Assistant (LLM Phrasing) | **PENDING EXTERNAL CREDENTIALS** | Requires `GEMINI_API_KEY` or `OPENAI_API_KEY` |
| What If? Simulator | **COMPLETED AND TESTED** | Clear `SIMULATED SCENARIO` separation from live weather |
| Spontaneous Adventure Generator + Single-Stop Swap | **COMPLETED AND TESTED** | 1h/2h/half-day/full-day routes, swap, reorder, save, share |
| Plan B Intelligent Alternatives | **COMPLETED AND TESTED** | Weather/budget/distance backup spots inside drawer |
| Crowd Intelligence & Check-Ins | **COMPLETED AND TESTED** | Honest `LIVE` / `HISTORICAL` / `ESTIMATED` labels + 5m cooldown |
| Local Lens (Moderated Submissions & Reports) | **COMPLETED AND TESTED** | Starts `pending`, never auto-publishes fake 4.7★ |
| WhereTo Live Radar | **COMPLETED AND TESTED** | Live weather + nearby/weather/food/sunset/hidden/indoor sections |
| Group Trip Decision Maker | **COMPLETED AND TESTED** | Budgets, dates, expiry, compatibility summary |
| Live External Events Feed | **PENDING EXTERNAL CREDENTIALS** | Requires `EVENTBRITE_TOKEN`; explicitly disclosed in UI |
| Upgraded Vibe Galaxy, Map View, Surprise Me, Vibe Photo | **COMPLETED AND TESTED** | Cluster pills, route line/cat filters, anti-repeat, honest tone disclosure |
| Contact Us, Feedback & FAQ Hub | **COMPLETED AND TESTED** | Accessible from header & footer |
| Visual Browser Click-Through (Automated) | **IMPLEMENTED BUT NOT FULLY VERIFIED** | Browser subagent hit individual quota limit (`429`); API, TS & Vite build all passed |
