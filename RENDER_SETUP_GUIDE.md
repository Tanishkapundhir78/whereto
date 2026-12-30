# Render Production Setup Guide — WhereTo

This guide documents **only the actual environment variables, build commands, and services referenced in the WhereTo codebase** (`https://github.com/Tanishkapundhir78/whereto`).

---

## A. Node.js & Render Web Service Configuration

| Setting | Value |
|---|---|
| **Runtime** | `Node` |
| **Node Version** | `22` (also pinned in `.nvmrc` and `package.json` `engines: >=22.12.0` to satisfy `vite@8` & `rolldown@1.4`) |
| **Root Directory** | *(leave blank / repo root)* |
| **Build Command** | `npm ci --no-audit --no-fund && RAYON_NUM_THREADS=1 NODE_OPTIONS="--max-old-space-size=448" npm run build` |
| **Start Command** | `npm start` |
| **Health Check Path** | `/api/health` |

---

## B. Storage & Persistence

WhereTo currently stores users, sessions, itineraries, memories, contact messages, feedback, crowd reports, reviews, and local submissions in a JSON store (`server/data/store.json`).

| Variable Name | Required? | Secret? | Purpose |
|---|---|---|---|
| `DATA_DIR` | Recommended for persistence | No | Directory path where `store.json` is written (defaults to `server/data`). On Render Free tier, the filesystem resets on redeploy unless you attach a Render Persistent Disk and point `DATA_DIR` to its mount path (e.g. `/var/data`). |

---

## C. Authentication & Security

Passwords are hashed using Node's built-in `crypto.scryptSync` with per-user random salt and verified with `crypto.timingSafeEqual`. Sessions are random 192-bit tokens stored server-side with a 14-day expiry.

| Variable Name | Required? | Secret? | Where to Obtain | Purpose |
|---|---|---|---|---|
| `GOOGLE_CLIENT_ID` | Optional | No (public client ID) | Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client ID (Web) | Enables real Google OAuth ID-token verification at `POST /api/auth/google`. Without it, Google Sign-In honestly reports unconfigured while email/password & Guest Mode work normally. |

---

## D. Resend Email Delivery (Verification, Password Reset & Contact Us)

WhereTo calls the **Resend HTTPS API** (`https://api.resend.com/emails`) directly from the backend (`server/services/emailService.ts`) — zero extra npm SDK required.

| Variable Name | Required? | Secret? | Where to Obtain | Purpose |
|---|---|---|---|---|
| `RESEND_API_KEY` | Optional (required for real inbox email) | **Yes** | https://resend.com/api-keys | Sends email verification codes (`POST /api/auth/signup`), password reset tokens (`POST /api/auth/forgot-password`), and Contact Us acknowledgements (`POST /api/support/contact`). |
| `EMAIL_FROM` | Optional | No | Verified sender in Resend Domains | Sender address (defaults to `WhereTo <onboarding@resend.dev>` for testing). For sending to arbitrary recipients in production, verify your own domain in Resend → **Domains** and set e.g. `WhereTo <hello@yourdomain.com>`. |
| `ADMIN_EMAIL` | Optional | No | Your inbox address | When set alongside `RESEND_API_KEY`, every Contact Us submission sends a real notification email to this inbox. |

> **Important:** When `RESEND_API_KEY` is unset, WhereTo **does not pretend an email was sent** — it stores contact inquiries persistently with ticket IDs and returns `acknowledgementEmailSent: false` / `adminNotified: false`, and shows verification/reset preview codes strictly for testing.

---

## E. External APIs

| Variable Name | Required? | Secret? | Where to Obtain | Purpose |
|---|---|---|---|---|
| `OPENWEATHER_API_KEY` | Optional | **Yes** | https://openweathermap.org/api | Secondary weather provider fallback (primary Open-Meteo and tertiary `wttr.in` + browser Open-Meteo fallback all work key-free). |
| `GEMINI_API_KEY` | Optional | **Yes** | https://aistudio.google.com/apikey | Optional LLM conversational phrasing for the Decision Assistant (still strictly grounded on verified DB records; deterministic NLU fallback works without a key). |
| `OPENAI_API_KEY` | Optional | **Yes** | https://platform.openai.com/api-keys | Alternative LLM phrasing provider for the Decision Assistant if `GEMINI_API_KEY` is not set. |
| `EVENTBRITE_TOKEN` | Optional | **Yes** | https://www.eventbrite.com/platform/api | Enables live external event-feed indicator in WhereTo Live. |

**Key-free APIs already working out of the box:**
- **Open-Meteo** (`api.open-meteo.com`) — live weather, forecasts, sunrise/sunset
- **wttr.in** (`wttr.in`) — server-side weather fallback when shared cloud IPs are rate-limited
- **OSRM** (`router.project-osrm.org`) — real road distance & driving time (`/api/directions`)
- **OpenStreetMap / Nominatim / Overpass** — map tiles & city/place discovery

---

## F. How to Apply Changes in Render

1. Go to **Render Dashboard → `whereto`**.
2. Open **Settings**:
   - Confirm **Build Command** is:
     `npm ci --no-audit --no-fund && RAYON_NUM_THREADS=1 NODE_OPTIONS="--max-old-space-size=448" npm run build`
   - Confirm **Start Command** is: `npm start`
   - Confirm **Health Check Path** is: `/api/health`
3. Open **Environment**:
   - Set `NODE_VERSION` = `22`
   - Add any optional keys above (`RESEND_API_KEY`, `EMAIL_FROM`, `ADMIN_EMAIL`, `OPENWEATHER_API_KEY`, `GEMINI_API_KEY`, `GOOGLE_CLIENT_ID`, `DATA_DIR`).
4. Click **Save Changes** — Render triggers a new build automatically.
5. Verify deployment in **Logs**, then open:
   - `https://whereto-1.onrender.com/api/health` → should return `{"ok":true,"service":"whereto","version":"2.0",...}`
   - `https://whereto-1.onrender.com/api/weather?citySlug=jaipur` → should return real live temperature & `localTimeIso` matching IST (`Asia/Kolkata`).
