# DisasterLink

**Real-time community disaster information sharing for Sorsogon Province, Philippines.**

DisasterLink is a full-stack system: residents, barangay officials, LGU/MDRRMO staff, and government agencies report and verify incidents against a live map, while official hazard feeds from USGS, GDACS and Open-Meteo stream in alongside community data. Reports, accounts and bulletins are stored in SQLite behind an Express API, and every change is pushed to connected browsers over Socket.IO.

> **No mock data.** The seed reports, demo accounts and background "live simulation" were removed. Every report you see was submitted by a real account or arrived from an official feed. Sign up to create the first account.

---

## Architecture

```
Browser (React 18 + Vite)
   │  REST /api/*          ▲ Socket.IO events
   ▼                       │
Express API (server/index.js, port 4000)
   ├── bcrypt + JWT auth, role guards
   ├── SQLite (server/data/disasterlink.db, node:sqlite)
   └── Ingestion (server/ingest.js) every 5–10 min
         ├── USGS earthquakes (PH bounding box, M2.5+, 7 days)
         ├── GDACS alerts (global XML feed filtered to the Philippines)
         └── Open-Meteo rainfall / wind / temperature / river discharge
```

In development Vite proxies `/api` and `/socket.io` to port 4000, so `npm run dev` runs the whole system.

---

## Features

### Live situation map
- Leaflet map with street, **2026 satellite imagery**, and terrain basemaps
- Imagery is labelled `2026 imagery` in the legend and the satellite tile URL carries a **monthly version key**, so clients re-fetch fresh tiles on the first load of each new month
- **Windy weather overlay** — official Windy embed with wind, rain, temperature, clouds and waves layers on the live ECMWF model
- Clustered community incident markers (solid = verified, dashed = awaiting verification, grey = false alarm)
- **Live official alerts** layer: real USGS earthquakes and GDACS disaster alerts in and around the Philippines, with magnitude/depth and a link to the official source
- 17 evacuation centres with capacity
- Filters for hazard type, status and municipality
- Pin-drop reporting with reverse geocoding and Sorsogon barangay lookup

### Community feed & report drawer
- Report cards with type, status, priority, location, reporter and time-ago
- Upvotes (one per account or anonymous browser fingerprint, enforced in the database)
- Full detail drawer with verify / reject controls for authorized roles

### Official announcements
- Persisted, priority-coded bulletins from barangay, LGU and agency accounts
- Significant Philippine earthquakes (M5+, last 24 h) automatically generate an advisory credited to the USGS feed
- Broadcast instantly to every connected browser

### Government dashboard
- Live counts for total, verified, unverified and false-alarm reports
- Recharts breakdowns by hazard type, status, municipality and time
- Moderation queue — verification now requires an official role on the server, not just in the UI
- Announcement composer

### Accounts & roles
| Role | Capabilities |
| --- | --- |
| Resident | Submit reports, vote, follow map and feed |
| Barangay Official | + verify/reject reports, post barangay announcements |
| LGU / MDRRMO | + province-wide moderation and critical bulletins |
| Government Agency | + official agency advisories |

Registering an official account requires the office access code (default `SORSOGON-DRRM-2026`, override with `OFFICIAL_ACCESS_CODE`). Passwords are hashed with bcrypt; sessions are 30-day JWTs.

### AI assistant (Google Gemini)
- Chat grounded in the currently loaded incidents and announcements
- "Analyze with AI" on the report form
- Announcement drafting for officials

Requires `VITE_GEMINI_API_KEY`; everything else works without it.

---

## Tech stack

| Area | Technology |
| --- | --- |
| Frontend | React 18, Vite 5, Tailwind CSS 3 |
| Mapping | Leaflet, react-leaflet, react-leaflet-cluster |
| Charts | Recharts |
| Backend | Node.js 22, Express 4 |
| Database | SQLite via built-in `node:sqlite` (no native build step) |
| Realtime | Socket.IO 4 (server + client) |
| Auth | bcryptjs, jsonwebtoken |
| Live data | USGS, GDACS, Open-Meteo |
| Weather visualisation | Windy.com embed (ECMWF) |
| AI | Google Gemini 1.5 Flash (REST) |

---

## Getting started

### Prerequisites
- **Node.js 22+** (required for the built-in `node:sqlite` module)
- npm

### Install and run

```bash
npm install
npm run dev
```

`npm run dev` starts both processes:

- **API** → `http://localhost:4000`
- **Web app** → `http://localhost:5173` (Vite proxies `/api` and `/socket.io`)

The first request to the API ingests live feeds immediately; the sidebar shows the sync time and feed counts. Data is stored in `server/data/disasterlink.db`.

### Environment variables

Copy `.env.example` to `.env`. Only the Gemini key is needed for the AI features; the backend works with sane defaults.

| Variable | Used by | Purpose |
| --- | --- | --- |
| `VITE_GEMINI_API_KEY` | frontend | AI chatbot, report analysis |
| `PORT` | API | API port (default `4000`) |
| `OFFICIAL_ACCESS_CODE` | API | Code required to register barangay/LGU/agency accounts |
| `JWT_SECRET` | API | Token signing key; auto-generated into `server/data/.jwt-secret` if unset |
| `DB_PATH` | API | SQLite file location |
| `VITE_API_URL` | frontend | API base when hosted separately (default `/api`) |
| `VITE_API_ORIGIN` | frontend | Socket.IO origin when hosted separately |

### Production

```bash
npm run build   # builds the SPA into dist/
npm start       # Express serves dist/ and the API on port 4000
```

The `netlify.toml` in this repo only deploys the static frontend. A hosted backend is required: deploy `server/` to a Node host with a persistent volume for the SQLite file, then set `VITE_API_URL` and `VITE_API_ORIGIN` on the frontend.

---

## Map imagery, monthly refresh and Windy

**Basemaps** (`src/config/mapConfig.js`)

| Style | Source | Freshness |
| --- | --- | --- |
| Street | OpenStreetMap | Continuous |
| Satellite | Esri World Imagery (Maxar/Earthstar) | Provider publishes new mosaics continuously |
| Terrain | OpenTopoMap | Continuous |

Esri does not expose a per-tile "capture date" API, so the app does the two things it can guarantee:

1. `IMAGERY_VERSION` is derived from the current year and month (`2026-11`), and is appended to the satellite tile URL. Each month produces a new URL, which defeats stale browser/CDN caches and makes the client request the newest published mosaic.
2. The legend states the imagery year and the month it was last refreshed, so operators can see map freshness at a glance.

To force an immediate refresh (for example after a major imagery update), change `IMAGERY_VERSION` in `src/config/mapConfig.js`.

**Windy**

The map's **Windy Weather** button opens the official Windy embed (Windy.com, ECMWF model) with five layers: wind, rain, temperature, clouds and waves, centred on Sorsogon and defaulting to km/h, °C and mm. No API key is required — this is Windy's supported embeddable widget.

Windy's *data* APIs (Point Forecast and Map Forecast) are keyed products; the Map Forecast API starts at €990/year and its free testing key is not for production. Numeric per-municipality values (rainfall, wind, river discharge) therefore continue to come from the key-free Open-Meteo API, while Windy supplies the visual weather model. If you obtain a Windy key, the embed can be replaced by their Map Forecast library without changing the rest of the app.

---

## API reference

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | – | Service status and report count |
| `GET` | `/api/bootstrap` | – | Reports, announcements, hazards, weather, feed status |
| `POST` | `/api/auth/register` | – | Create an account (official roles need the access code) |
| `POST` | `/api/auth/login` | – | Email + password → JWT |
| `GET` | `/api/auth/me` | Bearer | Current account |
| `GET` | `/api/reports` | – | 300 most recent reports |
| `POST` | `/api/reports` | optional | Submit a report (anonymous allowed, rate-limited) |
| `PATCH` | `/api/reports/:id/status` | barangay+ | Verify or mark false alarm |
| `POST` | `/api/reports/:id/vote` | optional | Idempotent upvote |
| `GET` | `/api/announcements` | – | 100 most recent bulletins |
| `POST` | `/api/announcements` | barangay+ | Publish a bulletin |
| `GET` | `/api/hazards` | – | Live USGS/GDACS snapshot + feed status |
| `GET` | `/api/weather` | – | Per-municipality rainfall, wind, river discharge |
| `GET` | `/api/feeds/status` | – | Last ingest result per source |

### Realtime events

| Event | Payload |
| --- | --- |
| `bootstrap` | Full snapshot sent on connect |
| `report:new` | Newly created report |
| `report:updated` | Report after verification or vote |
| `announcement:new` | Newly published bulletin |
| `hazards:updated` | Fresh hazard snapshot (every 5 min) |
| `weather:updated` | Fresh weather snapshot (every 10 min) |

---

## Project structure

```
server/
├── index.js        # Express app, routes, Socket.IO, static dist
├── db.js           # node:sqlite schema + row serializers
├── auth.js         # bcrypt, JWT, role middleware
├── ingest.js       # USGS, GDACS, Open-Meteo ingestion + scheduler
└── data/           # disasterlink.db, JWT secret (git-ignored)

src/
├── App.jsx                     # Shell, boot screen, tabs, modals
├── context/AppContext.jsx      # API-backed store, realtime subscription, stats
├── lib/
│   ├── api.js                  # REST client + token storage
│   ├── socket.js               # Shared Socket.IO connection
│   └── ai.js                   # Gemini client
├── config/
│   └── mapConfig.js            # 2026 basemaps, monthly imagery version, Windy embed
├── data/
│   ├── constants.js            # Hazard taxonomy, roles, municipalities, coordinates
│   └── evacCenters.js          # 17 evacuation centres
└── components/                 # Header, Sidebar, Map, Feed, Dashboard, Modals, Toast, AI
```

### Report shape (API)

```js
{
  id: 12,
  type: 'flood',                 // flood | landslide | fire | earthquake |
                                 //   typhoon | rescue | volcanic
  title: 'Knee-deep flooding on Rizal Street',
  description: '...',
  location: 'Rizal Street, Bitan-o, Sorsogon City',
  municipality: 'Sorsogon City',
  barangay: 'Bitan-o',
  coordinates: [12.9742, 124.0031],
  status: 'unverified',          // unverified | verified | false_alarm
  priority: 'high',              // critical | high | medium | low
  reportedBy: 'Test Resident',
  reporterRole: 'resident',
  timestamp: '2026-11-30T09:21:29.733Z',
  upvotes: 3,
  source: 'community'
}
```

Priorities are derived server-side from hazard type unless overridden.

---

## Resetting the database

```bash
# stop the dev servers first
rm -f server/data/disasterlink.db*
npm run dev      # recreates the schema and re-ingests live feeds
```

Accounts, reports and bulletins live only in this file — back it up before resetting.

---

## Known limitations

- **USGS/GDACS/Open-Meteo are the only key-free official feeds with APIs.** PAGASA and PHIVOLCS publish bulletins as PDFs/web pages, not APIs, so their warnings are not ingested automatically; agencies can post them as announcements.
- Global feeds are not local ground truth: USGS reports instrumented earthquakes, not barangay flood depth. Community reports remain the human layer and still need verification.
- Feed coverage varies. In quiet periods GDACS may return zero Philippine alerts, and an empty announcement list simply means no official bulletin has been issued.
- Photo/evidence upload is UI-only (no storage backend).
- No SMS/push channel; realtime updates require an open browser tab.
- SQLite is single-node. For multi-instance deployment, move to PostgreSQL and a Socket.IO adapter.
- `VITE_GEMINI_API_KEY` is exposed in the client bundle; proxy AI calls through the server before public deployment.
- Windy's numeric APIs require a paid/partner key; only the embed widget is integrated. Windy iframes also need outbound internet access, so they are unavailable on fully offline deployments.
- Satellite imagery freshness is controlled by Esri's publication schedule. The app refreshes its tile requests monthly, but cannot make new imagery exist sooner.
- Emergency numbers in the UI are placeholders — verify them with PDRRMO Sorsogon.

---

## Roadmap ideas

- Ingestion adapters for PAGASA/PHIVOLCS bulletins and ReliefWeb
- Image uploads with object storage
- SMS / push notifications for critical alerts
- PostgreSQL + Redis adapter for multi-instance scaling
- Offline-first reporting for low-connectivity barangays

---

## Data & attribution

- Earthquakes: [USGS Earthquake Hazards Program](https://earthquake.usgs.gov/) (public domain)
- Disaster alerts: [GDACS](https://www.gdacs.org/) (EU/UN, public domain)
- Weather and river discharge: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0)
- Map tiles: © OpenStreetMap contributors, Esri World Imagery (Maxar, Earthstar Geographics), OpenTopoMap
- Weather visualisation: [Windy.com](https://www.windy.com/) (ECMWF model) via the official embed widget
- Geocoding: OpenStreetMap Nominatim
