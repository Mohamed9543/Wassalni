# Wassalni (وصّلني) — Complete App Guide

> A walkthrough of the whole app, from scratch: what it is, how it's built, every screen,
> and every backend function. Written from the code as of December 2026.

---

## 1. What is Wassalni?

**Wassalni** ("take me there" in Tunisian Arabic) is a public-transport companion app for
Tunisia. It shows buses, the Tunis light metro and the TGM train near the user, with live
vehicle positions, estimated arrival times (ETA), route search, crowding levels, and community
incident reports. An admin back-office lets operators manage the network.

**Who it's for**
- **Riders**: find what's coming near them, how full it is, how to get from A to B, and
  report problems.
- **Admins/operators**: manage lines and vehicles, handle reports, manage users, and see
  an audit trail of every admin action.

**Key features at a glance**

| Feature | Where |
|---|---|
| Live map of nearby vehicles and stops | Map tab |
| Search and filter lines (bus / metro / train) | Schedules tab |
| Line detail: route map, stops, live vehicles, ETA, traffic status | `line/[id]` |
| Vehicle detail: position, distance, ETA, occupancy | `vehicle/[id]` |
| A→B route search (direct or one transfer) | Directions |
| Incident reporting in three steps with a reference code | Report tab |
| AI assistant answering from live network data | Assistant |
| Favourites (lines, trips) synced to the account | Line detail, Directions, Settings |
| Alerts for disruptions on favourite lines | Notifications |
| 4 languages (Arabic, Tunisian Darija, French, English) with RTL | Settings |
| Light/dark theme, three text sizes | Settings |
| Offline fallback with cached data | Map, Line detail |
| Admin dashboard, CRUD, CSV export, audit log | `/admin` |

---

## 2. Architecture

```
Wassalni/
├── backend/    Node.js + Express REST API, MongoDB (Mongoose), Socket.io
└── frontend/   Expo (React Native) + expo-router + NativeWind (Tailwind) — runs on iOS, Android and Web
```

```
 ┌──────────────────────┐   HTTP (axios, JWT)    ┌──────────────────────────┐
 │  Expo app            │ ─────────────────────▶ │  Express API  /api/*     │
 │  (iOS/Android/Web)   │                        │  helmet, cors, zod,      │
 │                      │ ◀───── WebSocket ────── │  rate limits, JWT        │
 └──────────────────────┘   Socket.io events     └────────────┬─────────────┘
                                                              │ Mongoose
                                     GPS devices ──x-device-key──▶ │
                                                       ┌──────▼──────┐
                                                       │  MongoDB    │
                                                       └─────────────┘
                                         Anthropic API ◀── assistant (optional)
```

**Backend stack:** Express 4, Mongoose 8, Socket.io 4, zod (validation), jsonwebtoken +
bcryptjs (auth), google-auth-library (Google sign-in), express-rate-limit, helmet, morgan,
`@anthropic-ai/sdk` (assistant).

**Frontend stack:** Expo SDK 51, expo-router 3 (file-based routing), NativeWind (Tailwind
classes), react-i18next, axios, socket.io-client, react-native-maps (mobile) / Leaflet (web),
expo-location, expo-notifications, expo-secure-store, AsyncStorage.

**Design language:** off-white "paper" (`#FBFAF7`) and near-black "ink" (`#101010`) surfaces,
with a lime accent (`#D7F25B`). Type is Space Grotesk for text and JetBrains Mono for numbers
(ETAs, codes). Each line type has its operator's colour: bus yellow `#F6C81B` (TRANSTU),
metro green `#2E8B47`, train blue `#1C75BC` (SNCFT).

---

## 3. Running the app

```powershell
# Backend (port 5000)
cd backend
npm install
npm run seed          # wipes & loads metro lines, TGM, demo buses, vehicles, pricing
npm run dev
```

```powershell
# Frontend (Expo; web on port 8081)
cd frontend
npm install
npx expo start --web
```

**Environment (`backend/.env`, see `.env.example`):**

| Variable | Purpose |
|---|---|
| `PORT` | API port (default 5000) |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Signs user tokens (30-day expiry) |
| `CORS_ORIGIN` | Allowed origin(s) for HTTP and sockets |
| `VEHICLE_INGEST_KEY` | Shared key GPS devices send in `x-device-key` |
| `ANTHROPIC_API_KEY` | Enables the AI assistant (optional) |
| `GOOGLE_CLIENT_ID` | Enables Google sign-in (optional) |

The frontend reads `apiUrl` / `socketUrl` / `googleClientId` from `frontend/app.json → extra`.
On a physical phone, replace `localhost` with your computer's LAN IP.

**Making an admin:** register in the app, then run `npm run promote-admin -- you@example.com`
in `backend/`.

---

## 4. Data model (MongoDB)

All multilingual names use the shape `{ fr, ar, tn?, en? }` (French and Arabic required).
Coordinates are GeoJSON `[longitude, latitude]`.

### User
| Field | Notes |
|---|---|
| `name`, `email` (unique, lowercase) | |
| `password` | bcrypt-hashed (10 rounds) on save. Required unless `googleId` is set |
| `googleId` | Set for Google accounts (unique, sparse) |
| `preferredLanguage` | `ar` · `tn` · `fr` · `en` (default `fr`) |
| `role` | `user` · `admin` |
| `favoriteLines`, `favoriteStops` | Refs to Line / Stop |
| `favoriteTrips[]` | `{ fromStopId, fromLabel, toStopId, toLabel }` |

Methods: `comparePassword(candidate)` and `toPublicJSON()`, which returns the safe profile
with `hasPassword` and never includes the hash.

### Line
`number`, `type` (`bus`·`metro`·`train`), `name`, `color`, `stops[]` (ordered refs to Stop),
`path` (GeoJSON LineString), `active`.

### Stop
`name`, `location` (Point, **2dsphere index**), `city` (default "Tunis").

### Vehicle
`code`, `line`, `location` (Point, **2dsphere index**), `heading`, `speedKmh`,
`status` (`in_service`·`delayed`·`out_of_service`),
`occupancy` (`empty`·`low`·`medium`·`high`·`full`), `lastUpdated`.

### Report
`user?`, `line?`, `vehicle?`, `type` (`delay`, `overcrowding`, `breakdown`, `cleanliness`,
`driver_behavior`, `stop_inaccessible`, `accident`, `other`), `description` (≤1000 chars),
`location?`, `status` (`pending` → `reviewed` → `resolved`).

### Pricing
`network`, `label`, `priceMillimes` (1 DT = 1000 millimes), `verified`. Unverified prices are
marked as unconfirmed in the UI.

### AuditLog
`admin`, `action` (e.g. `line.create`), `entityType`, `entityId`, `summary` (a one-line
description). Indexed on `createdAt` descending.

---

## 5. Backend — every file and function

### 5.1 Boot

| File | Function | What it does |
|---|---|---|
| `server.js` | `start()` | Loads `.env`, registers all models, connects to MongoDB, creates the Express app and HTTP server, attaches Socket.io (stored on `app.set("io")` so controllers can emit), registers socket handlers, and listens on `PORT`. Exits with code 1 on failure. |
| `app.js` | `createApp()` | Builds Express with `helmet`, `cors`, JSON body parsing and `morgan` logging, mounts every route under `/api`, then the 404 and error handlers. |
| `config/db.js` | `connectDB()` | Connects Mongoose with `MONGODB_URI`. Forces DNS to 8.8.8.8 / 1.1.1.1 so `mongodb+srv://` SRV lookups work on Windows setups where they otherwise fail. |
| `models/index.js` | — | Requires every model so `populate()` across models always works. |

### 5.2 Middleware

| File | Function | What it does |
|---|---|---|
| `auth.js` | `optionalAuth` | Reads the `Bearer` token if present and valid and sets `req.user`. Otherwise continues anonymously. |
| | `requireAuth` | 401 if the token is missing, invalid or expired. |
| | `requireAdmin` | 403 unless `req.user.role === "admin"`. |
| `deviceAuth.js` | `requireDeviceKey` | Guards GPS ingestion. Compares the `x-device-key` header with `VEHICLE_INGEST_KEY` in constant time (`timingSafeEqual`). |
| `validate.js` | `validateBody(schema)` | Validates `req.body` against a zod schema. On failure it returns 400 with per-field `errors[]`; on success it replaces the body with the parsed data. |
| `rateLimit.js` | `reportLimiter` | 20 reports per 10 min |
| | `vehiclePositionLimiter` | 120 position updates per min |
| | `authLimiter` | 20 login/register/Google attempts per 15 min |
| | `assistantLimiter` | 15 questions per 10 min (each one is a paid LLM call) |
| `errorHandler.js` | `notFound`, `errorHandler` | JSON 404 for unknown routes; the central handler logs errors and returns `{ message }` with `err.statusCode` or 500. |

### 5.3 Utilities and services

| File | Function | What it does |
|---|---|---|
| `utils/eta.js` | `haversineDistanceKm(a, b)` | Great-circle distance in km between two `[lng, lat]` points. |
| | `estimateEtaMinutes(from, to, speedKmh)` | Distance ÷ speed. Uses the vehicle's speed if above 3 km/h, otherwise an average urban speed of 22 km/h. Returns `{ distanceKm, etaMinutes }` (minimum 1 min). |
| `utils/routing.js` | `findNearestStop(coords)` | Geo `$near` query for the closest stop within 1.5 km. |
| | `legSummary(line, board, alight, stops)` | Builds one trip leg: line info, boarding and alighting stops, and number of stops between them. |
| | `findDirections(from, to)` | Simple router: snaps both points to their nearest stops, then looks for **(1)** a direct line serving both, or **(2)** one transfer at a stop shared by two lines. Returns `type: "direct" | "transfer" | "unavailable"` with a `reason` (`no_nearby_stop`, `same_stop` or `no_route_found`). It is not a full journey planner. |
| `utils/trafficStatus.js` | `computeTrafficStatus(lineId)` | Counts *pending* disruptive reports (delay, breakdown, stop inaccessible, accident) on the line in the last hour: **0 → `fluide`**, **1–2 → `modere`**, **≥3 → `perturbe`**. Based on real reports only, never simulated. |
| `services/assistantContext.js` | `buildNetworkContext()` | For each active line: active vehicle count, traffic status, and up to 5 recent pending reports. |
| | `formatContextForPrompt(snapshot)` | Turns that snapshot into the plain-text block sent to the AI. |

### 5.4 Sockets (`sockets/vehicleSocket.js`)

`registerVehicleSocket(io)` handles:

| Client → server | Effect |
|---|---|
| `line:subscribe` (lineId) | Joins room `line:<id>` |
| `line:unsubscribe` (lineId) | Leaves the room |

| Server → client | When |
|---|---|
| `vehicle:update` (vehicle) | A GPS device posts a new position (sent to that line's room only) |
| `report:new` (report) | Anyone submits a report (broadcast to everyone) |

### 5.5 REST API — routes and controllers

Base URL: `/api`. 🔓 public · 👤 signed in · 🛡️ admin · 📡 device key

**Health**
| Method | Path | Handler |
|---|---|---|
| GET 🔓 | `/health` | Returns `{ status: "ok" }` |

**Auth — `authController.js`**
| Method | Path | Function | What it does |
|---|---|---|---|
| POST 🔓 | `/auth/register` | `register` | Validates name, email, password (6–72) and optional language. 409 if the email exists. Creates the user and returns `{ token, user }`. |
| POST 🔓 | `/auth/login` | `login` | Checks the password and returns `{ token, user }`, or 401 "Invalid credentials". |
| POST 🔓 | `/auth/google` | `googleAuth` | Verifies a Google ID token against `GOOGLE_CLIENT_ID`. Finds the user by `googleId`, otherwise links an existing account with the same email, otherwise creates one. Returns 503 if Google sign-in isn't configured. |
| GET 👤 | `/auth/me` | `getMe` | Current user's public profile. |
| PATCH 👤 | `/auth/me` | `updateMe` | Updates `name` and/or `preferredLanguage`. |
| GET 👤 | `/auth/me/favorites` | `getFavorites` | Populated favourite lines and stops, plus trips. |
| PUT 👤 | `/auth/me/favorites` | `updateFavorites` | Replaces any of the three favourite lists. |
| POST 👤 | `/auth/me/favorites/merge` | `mergeFavorites` | Merges favourites saved on the device as a guest into the account (no duplicates; trips are deduplicated by from→to). |

Helper: `signToken(user)` creates a JWT `{ id, role }` valid for 30 days.
`getGoogleClient()` creates the OAuth client once and reuses it.

**Lines — `lineController.js`**
| Method | Path | Function | What it does |
|---|---|---|---|
| GET 🔓 | `/lines?type=&q=` | `listLines` | Active lines sorted by number, optionally filtered by type and a case-insensitive search on number or name. Each line gets a `trafficStatus`. The `path` field is left out to keep responses small. |
| GET 🔓 | `/lines/:id` | `getLine` | One line with its stops populated and its `trafficStatus`. |
| GET 🔓 | `/lines/:id/vehicles?lng=&lat=` | `getLineVehiclesWithEta` | In-service vehicles on the line. If the user's position is given, adds `distanceKm` and `etaMinutes` and sorts nearest first. Returns `{ line, vehicles }`. |

**Vehicles — `vehicleController.js`**
| Method | Path | Function | What it does |
|---|---|---|---|
| GET 🔓 | `/vehicles/nearby?lng=&lat=&radius=&type=` | `listNearbyVehicles` | In-service vehicles within `radius` (default 3 km, max 100 results), with their line, optionally filtered by line type. |
| GET 🔓 | `/vehicles/:id` | `getVehicle` | One vehicle with its line. |
| PATCH 📡 | `/vehicles/:id/position` | `updateVehiclePosition` | **GPS ingestion.** Updates position, heading, speed, status and occupancy, stamps `lastUpdated`, then sends `vehicle:update` to the line's socket room. |

**Stops — `stopController.js`**
| Method | Path | Function | What it does |
|---|---|---|---|
| GET 🔓 | `/stops/nearby?lng=&lat=&radius=` | `listNearbyStops` | Up to 20 stops within 1.2 km. For each stop: its distance from the user and `nextPassages`, i.e. the soonest vehicle ETA for every line serving it, sorted by ETA. |

**Directions — `directionsController.js`**
| Method | Path | Function | What it does |
|---|---|---|---|
| GET 🔓 | `/directions?fromLng=&fromLat=&toLng=&toLat=` | `getDirections` | Checks all four coordinates are present, then calls `findDirections`. |

**Reports — `reportController.js`**
| Method | Path | Function | What it does |
|---|---|---|---|
| POST 🔓/👤 | `/reports` | `createReport` | Rate-limited and validated; anonymous or signed in. Saves line, vehicle, type, description and location, then broadcasts `report:new`. |
| GET 🔓 | `/reports?line=&status=&ids=` | `listReports` | Latest 200 reports, filterable by line, status, or a comma-separated list of ids (used for "My reports"). |

**Pricing — `pricingController.js`**
| Method | Path | Function |
|---|---|---|
| GET 🔓 | `/pricing` | `listPricing`: all fares sorted by network |

**Assistant — `assistantController.js`**
| Method | Path | Function | What it does |
|---|---|---|---|
| POST 🔓 | `/assistant/ask` | `askAssistant` | Rate-limited; question 1–500 chars. Returns 503 `assistant_not_configured` if there is no API key. Otherwise it builds the live network snapshot and asks Claude with a strict system prompt: answer **only** from the supplied data, never invent schedules, reply in the user's language, 2–4 sentences. Returns `{ answer, network }`. The SDK is loaded only when needed, so the server still runs without it. |

**Admin — `adminController.js`** (every route needs 🛡️ admin)

Every write action calls `logAudit(req, {...})`, which records an AuditLog entry without
waiting for it. If writing the log fails, the action itself still succeeds.

| Method | Path | Function | What it does |
|---|---|---|---|
| GET | `/admin/stats` | `getStats` | Totals (users, active lines, stops, vehicles, active vehicles) and report stats: total, last 24h, last 7 days, by status, by type, and the top 10 most-reported lines. |
| GET | `/admin/users` | `listUsers` | Latest 200 users, without passwords. |
| PATCH | `/admin/users/:id/role` | `updateUserRole` | Sets the role to `user` or `admin`. |
| DELETE | `/admin/users/:id` | `deleteUser` | Deletes a user; admins can't delete themselves. |
| POST | `/admin/lines` | `createLine` | 409 if the same type and number already exist. |
| PUT | `/admin/lines/:id` | `updateLine` | Partial update (number, type, name, colour, stops, active). |
| DELETE | `/admin/lines/:id` | `deleteLine` | Deletes the line **and its vehicles**. |
| POST | `/admin/stops` | `createStop` | Name plus `lng`/`lat` plus city. |
| PUT | `/admin/stops/:id` | `updateStop` | Partial update; the location changes only when both coordinates are given. |
| DELETE | `/admin/stops/:id` | `deleteStop` | Deletes the stop and removes it from every line's stop list. |
| GET | `/admin/vehicles` | `listVehiclesAdmin` | All vehicles, including out-of-service ones, with their lines. |
| POST | `/admin/vehicles` | `createVehicle` | Code, line, `lng`/`lat`, status, occupancy. |
| PUT | `/admin/vehicles/:id` | `updateVehicleAdmin` | Code, line, status, occupancy. |
| DELETE | `/admin/vehicles/:id` | `deleteVehicle` | |
| PATCH | `/admin/reports/:id/status` | `updateReportStatus` | `pending`, `reviewed` or `resolved`. |
| GET | `/admin/audit-logs?limit=` | `listAuditLogs` | Newest first, with admin name and email (default 50, max 200). |

All request bodies are checked by the zod schemas in `validation/schemas.js`: ids must be
24-character hex, coordinates in range, colours `#RRGGBB`, enums enforced.

### 5.6 Scripts

| Script | Function | What it does |
|---|---|---|
| `npm run seed` | `seed()` | **Deletes** lines, stops, vehicles and pricing, then creates: 66 real Tunis metro stations (shared stations created once), **6 metro lines** (M1–M6) and the **TGM** train, **4 demo bus lines** B101–B104 (labelled "demo"; not real TRANSTU routes), **25 vehicles** at real stations with random occupancy, and **unverified placeholder pricing** (bus and metro 0.500 DT, TGM 0.900 DT). Users and reports are not touched. |
| `npm run promote-admin -- <email>` | `promote()` | Makes an existing account an admin. |

---

## 6. Frontend — app structure

### 6.1 Startup (`app/_layout.tsx`)

`RootLayout` loads the fonts while the splash screen stays up, then wraps the app in its
providers, outermost first:

```
SafeArea → Theme → FontScale → Language → Location → Auth → Toast → Favorites → Notification
```

`AppNavigator` waits until the auth check finishes. A signed-out user **starts on the login
screen**, a signed-in user starts on the map. It then hides the splash screen.
`FavoritesSync` and `ThemedStatusBar` are mounted here too.

### 6.2 Navigation map

```
/auth                       Login / Register (+ Google)
/(tabs)
   ├── index   (Map)        Around me
   ├── lines   (Schedules)  Search a line
   ├── report  (Report)     Report an incident
   └── settings             Settings & account
/line/[id]                  Line detail
/vehicle/[id]               Vehicle detail
/directions                 A → B route search
/assistant                  AI assistant (modal)
/admin                      Admin shell (guarded)
   ├── index                Dashboard
   ├── reports              Reports
   ├── lines                Lines
   ├── vehicles             Vehicles
   ├── users                Users
   └── audit                Audit log
```

**Tabs layout (`app/(tabs)/_layout.tsx`):** `TopNavBar` shows the lime dot and the
"Wassalni" title. `CustomTabBar` has four large tabs (at least 48 px tall) with a lime pill
on the active tab and screen-reader tab roles.

---

## 7. Screens, one by one

### 7.1 Login / Register — `app/auth/index.tsx`
- **Two modes** on one form: *Login* (email, password) and *Register* (name, email, password),
  switched with the link at the bottom.
- Password field with a **show/hide** eye toggle.
- **Continue with Google**: `expo-auth-session` gets a Google ID token, which is sent to
  `/auth/google`.
- Functions:
  - `handleSubmit()` checks the required fields, calls `login` or `register` from AuthContext,
    and shows the server's error message on failure.
  - `goAfterAuth(isAdmin)` sends admins to `/admin`. Other users go back, or to the tabs if
    there is no screen to go back to.
  - A `useEffect` handles the Google response.

### 7.2 Map — "Around me" — `app/(tabs)/index.tsx`
- **Location states:** *idle*, a full-screen "Enable your location" card with a button
  (the browser is only asked after a tap); *locating*, a spinner; *denied/error*, a message
  with a Retry button.
- **Live map** (`LiveMap`) centred on the user, with a marker for each vehicle in its
  line-type colour (tap opens the vehicle) or for each stop.
- **Floating bar:** "Where are you going?" opens **Directions**. The lime chat button opens
  the **Assistant**. The quick chips *Home / Work / Recent* currently open Schedules.
- **Bottom sheet** with a **LIVE** badge and a **Vehicles / Stops** switch:
  - *Vehicles*: cards with line number, name, distance or vehicle code, occupancy badge and
    ETA in minutes.
  - *Stops*: each nearby stop with its distance and **next passages** (line badge plus
    minutes).
  - Pull to refresh, and an "All schedules" link.
- Functions:
  - `loadVehicles()` calls `GET /vehicles/nearby` and caches the result.
  - `loadStops()` calls `GET /stops/nearby` and caches the result.
  - If a request fails, both fall back to the **offline cache** and show `OfflineBanner`
    with the time the data was saved.

### 7.3 Schedules — "Search a line" — `app/(tabs)/lines.tsx`
- Search box (number or destination), with requests delayed until 250 ms after typing stops.
- Filter chips: **All · Bus · Metro · Train**.
- List of line cards: coloured `LineBadge`, French and Arabic names, `TrafficPill`
  (Smooth / Moderate / Disrupted) and a type icon. Tapping opens the line detail.
- Empty state when nothing matches.

### 7.4 Line detail — `app/line/[id].tsx`
- Header with the line name, **traffic status** and a **star to follow/unfollow** (favourite).
- **Next vehicle** card: ETA and occupancy of the closest vehicle.
- **Map** showing the line path (polyline), every stop, and the live vehicles.
- **Active vehicles** list with ETA and occupancy; each opens the vehicle detail.
- **Stops timeline**: the ordered stops joined by a vertical line.
- **Report a problem** button that opens the Report tab with this line already selected.
- **Real time:** subscribes to the `line:<id>` socket room and applies `vehicle:update`
  events as they arrive. Unsubscribes when you leave the screen.
- **Offline:** shows cached line data with a banner; "not found" state if there is no data at all.

### 7.5 Vehicle detail — `app/vehicle/[id].tsx`
- Map showing the vehicle and **you**, joined by a **dashed line with a direction arrow**
  (`bearingDeg` and `midpoint` from `utils/geo`), zoomed to fit both.
- Card with line, vehicle code, occupancy, **ETA (min)** and **distance (km)**, worked out
  on the device from your position and the vehicle's speed.
- If location is off, a banner invites you to enable it.
- Live updates through the line's socket room. "Report a problem" button.

### 7.6 Directions — `app/directions.tsx`
- **From** and **To** fields with stop suggestions:
  - `searchStops(query)` (from 2 characters) searches matching lines, loads up to 5 of
    them, and suggests stops whose name contains the query.
  - `pickSuggestion(option)` fills in the field you were typing in.
- `handleSearchRoute()` calls `GET /directions` and shows:
  - **Direct** or **With transfer**, with one card per leg: line badge, board → alight,
    and number of stops. Tapping a leg opens that line.
  - A **star to save the trip** to favourites (`addFavoriteTrip`).
  - A clear "no route available" state otherwise.

### 7.7 Report an incident — `app/(tabs)/report.tsx`
A three-step flow:
1. **Choose** a line (optional; horizontal chips) and a **reason**:
   R1 Delay · R2 Breakdown · R3 Overcrowding · R4 Cleanliness · R5 Driver behaviour ·
   R6 Stop inaccessible · R7 Accident · R8 Other.
2. **Details:** a summary (line, whether your location is known) plus an optional
   description. Then **Submit**, with an inline error if it fails.
3. **Confirmation** with a reference code **`WSL-<year>-<last 5 chars of id>`**, and a
   button to send another report.

Functions:
- `handleSend()` posts to `/reports` with your GPS position if available, and saves the
  report id on the device (`wassalni:myReports`, last 50) so it shows up under "My reports".
- `reset()` returns to step 1.
- Opening the tab with `?lineId=` (from line or vehicle detail) pre-selects that line.

### 7.8 Settings — `app/(tabs)/settings.tsx`
| Section | What it does |
|---|---|
| **Account** | When signed in: name, email, an **Admin panel** button for admins, and **Log out** (back to `/auth`). When signed out: "Sign in". |
| **Appearance** | Light · Dark · System (`ThemeContext`) |
| **Text size** | Normal · Large · Extra large (`FontScaleContext`) |
| **Language** | العربية · Darija · Français · English (`LanguageContext`) |
| **Notifications** | Ask for permission, or show "enabled" |
| **Favourite lines** | Followed lines; tap to open |
| **Favourite trips** | Saved A→B trips, each with a remove button |
| **My reports** | Reports sent from this device with their current status (pending / reviewed / resolved) |
| **Pricing** | Fares in DT, labelled *unverified* when not confirmed by the operator |

### 7.9 AI assistant — `app/assistant.tsx`
- A chat screen (opens as a modal) with an empty-state intro, user and assistant message
  bubbles, and a typing spinner.
- `handleAsk()` posts the question to `/assistant/ask`. Errors appear as system messages:
  - not configured: the input is disabled with an explanation;
  - **429**: "too many questions, try again later";
  - anything else: a generic error.

---

## 8. Admin back-office (`/admin`)

### 8.1 Shell and access
- **`AdminGuard`**: only signed-in admins get in. Everyone else sees an "access denied"
  screen with a Back button. The server enforces the same rule.
- **`AdminShellContext`**: screens **≥ 860 px** wide get a fixed 240 px **sidebar**; narrower
  screens get a **hamburger and a slide-in drawer**. It also loads **stats once** and shares
  them between the sidebar (pending-reports badge) and the dashboard.
- **`AdminSidebar`**: Dashboard · Reports · Lines · Vehicles · Users · Audit, plus logout.
- Shared building blocks in `components/admin/`: `AdminHeader`, `AdminSearchBar`,
  `AdminFilterChips`, `AdminFormModal`, `StatCard`, `AdminSkeleton` (loading),
  `AdminEmptyState`, `AdminErrorState` (with retry). Results are confirmed with toasts.
- **CSV export** on every list (`utils/csv.ts → exportCsv`): a UTF-8 file with a BOM so Excel
  opens Arabic text correctly. It downloads in the browser and opens the share sheet on mobile.

### 8.2 Dashboard — `admin/index.tsx`
Stat cards (users, lines, stops, vehicles, reports and pending reports), a reports overview
by status and type, the **most-reported lines**, **quick actions**, and the **8 latest audit
entries** with a link to the full log. Pull to refresh reloads both stats and the audit list.

### 8.3 Reports — `admin/reports.tsx`
Search plus status filter chips (all / pending / reviewed / resolved; can be pre-set from
the URL). `advanceStatus(report)` moves a report one step forward:
**pending → reviewed → resolved**. CSV export.

### 8.4 Lines — `admin/lines.tsx`
Search, type filter and active filter.
- `handleCreate()` (number, type, French and Arabic names) blocks a duplicate type+number
  in the form before the server does the same check.
- `toggleActive(line)` activates or deactivates a line.
- `handleDelete(line)` asks for confirmation first, because the server also deletes the
  line's vehicles.
- CSV export.

### 8.5 Vehicles — `admin/vehicles.tsx`
Search, status filter and occupancy filter.
- `handleCreate()` (code, line, latitude/longitude) checks the coordinates are numbers and
  in range.
- `cycleStatus(v)` steps through in service → delayed → out of service.
- `cycleOccupancy(v)` steps through empty → … → full.
- `handleDelete(v)` asks for confirmation first.
- CSV export.

### 8.6 Users — `admin/users.tsx`
Search, role filter and user counts.
- `toggleRole(user)` switches between user and admin.
- `handleDelete(user)` asks for confirmation first.
- CSV export.

### 8.7 Audit log — `admin/audit.tsx`
The last 200 admin actions: an icon per entity type, the summary, which admin did it, and a
relative time ("5 min ago", from `utils/audit.ts → formatRelativeTime`). Filterable by
entity, searchable, and exportable to CSV.

---

## 9. Shared frontend logic

### 9.1 Contexts (app-wide state)

| Context | Provides | Notes |
|---|---|---|
| `AuthContext` | `status` (loading / signedOut / signedIn), `user`, `login`, `register`, `loginWithGoogle`, `logout`, `refreshUser` | On launch it reads the stored token and checks it with `/auth/me`. Any 401 from the API signs the user out. |
| `LocationContext` | `coords`, `status`, `requestLocation()` | Gets your position automatically only if permission was already granted; otherwise waits for a tap. |
| `FavoritesContext` | Favourite line, stop and trip lists, plus `toggleFavorite`, `isFavorite`, `toggleFavoriteStop`, `addFavoriteTrip`, `removeFavoriteTrip`, `replaceAllFavorites` | Saved on the device (AsyncStorage), so it works for guests too. |
| `FavoritesSync` | (no UI) | Once per sign-in, merges the device's favourites into the account and loads the merged result back. |
| `NotificationContext` | `status`, `requestPermission()` | Listens for `report:new` on the socket and shows a **local notification** only when: permission is granted, the type is disruptive (delay, breakdown, stop inaccessible, accident), and the line is one of your **favourites**. |
| `LanguageContext` | `language`, `setLanguage()` | Switches i18next. Arabic and Darija turn on right-to-left layout and reload the app (manual reload needed in Expo Go). |
| `ThemeContext` | `preference`, `activeScheme`, `setPreference()` | Light / dark / system, saved on the device. |
| `FontScaleContext` | `level`, `scale`, `setLevel()` | Scales NativeWind's `rem` ×1 / ×1.15 / ×1.3 so text grows across the whole app. |
| `ToastContext` | `showToast(message, kind)` | Bottom message that disappears after 3 s; tap to dismiss. |
| `AdminShellContext` | Layout mode, drawer, shared stats | Admin section only. |

### 9.2 Services

| File | Functions |
|---|---|
| `services/api.ts` | The axios client (10 s timeout). It adds the JWT to every request automatically, and on a 401 clears the token and signs the user out. It defines the TypeScript types (`Line`, `Stop`, `Vehicle`, `Report`, `DirectionsResult`, `AuthUser`, `AdminStats`, …) and one function per endpoint: `fetchNearbyVehicles`, `fetchVehicle`, `fetchLines`, `fetchLineDetail`, `fetchLineVehiclesWithEta`, `fetchNearbyStops`, `fetchDirections`, `fetchPricing`, `fetchReportsByIds`, `submitReport`, `registerAccount`, `loginAccount`, `googleAuth`, `fetchMe`, `updateMe`, `fetchServerFavorites`, `mergeServerFavorites`, `askAssistant`, `fetchAdminStats`, `fetchAdminAuditLogs`, `fetchAdminUsers`, `updateAdminUserRole`, `deleteAdminUser`, `createAdminLine`, `updateAdminLine`, `deleteAdminLine`, `fetchAdminVehicles`, `createAdminVehicle`, `updateAdminVehicle`, `deleteAdminVehicle`, `fetchAdminReports`, `updateAdminReportStatus`. |
| `services/socket.ts` | `getSocket()` (one shared connection), `subscribeToLine(id)`, `unsubscribeFromLine(id)` |
| `services/authStorage.ts` | `getToken`, `setToken`, `clearToken`: **SecureStore** on mobile, AsyncStorage on web |
| `services/offlineCache.ts` | `readCache(key)`, `writeCache(key, data)`: data saved with a `savedAt` timestamp under `wassalni:cache:*` |

### 9.3 Utilities

| File | Functions |
|---|---|
| `utils/geo.ts` | `haversineDistanceKm`, `estimateEtaMinutes` (on-device version of the server formula), `bearingDeg` (compass bearing A→B), `midpoint` |
| `utils/csv.ts` | `escapeCsvCell`, `buildCsv`, `exportCsv(name, headers, rows)` |
| `utils/apiError.ts` | `getApiErrorMessage(err, t)`: turns a failed admin request into a translated message based on its status: 401 session expired, 403 forbidden, 404 not found, 409 conflict (server text), no response = network, 5xx = server error, otherwise the server's message |
| `utils/audit.ts` | `AUDIT_ICON` (icon per entity type), `formatRelativeTime(iso, t)` |
| `constants/colors.ts` | `COLORS`, `colorForLineType(type)`, `iconForLineType(type)` |

### 9.4 Components

| Component | Purpose |
|---|---|
| `LiveMap` | One map component for every platform: **react-native-maps** on iOS/Android (`index.native.tsx`) and **Leaflet** on web (`index.web.tsx`, with emoji markers, a rotated arrow, and `zoomFromDelta` to match zoom levels). Props: `region`, `markers`, `polyline` (can be dashed), `arrow`, `showsUserLocation`, `height`. |
| `LineBadge` | Line number badge in the line-type colour |
| `TrafficPill` | Green / orange / red traffic status label |
| `OccupancyBadge` | Crowding level, from empty to full, with colour and icon |
| `OfflineBanner` | "Offline — data from HH:MM" alert |
| `AdminGuard` | Admin access gate |

### 9.5 Internationalisation
`src/i18n/index.ts` picks the device language if supported (falling back to French) and loads
`ar.json`, `tn.json`, `fr.json` and `en.json` (about 335 keys each). `RTL_LANGUAGES = ["ar", "tn"]`.

---

## 10. Key user flows, end to end

**"When does my metro arrive?"**
Open the app → tap *Enable my location* → the Map tab calls `/vehicles/nearby` → markers and
cards show ETA and occupancy → tap a card → vehicle detail shows the distance and ETA from
your position, updated live as GPS positions arrive.

**"How do I get from Barcelone to Ariana?"**
Tap *Where are you going?* → type "Barc" and pick *Place de Barcelone* → type "Ari" and pick
*Ariana* → *Search* → the server snaps both to stops and finds a direct line or one transfer
→ the result shows legs and stop counts → tap ☆ to save the trip.

**"My bus broke down"**
Report tab → choose the line → R2 *Breakdown* → add a note → *Submit* → the server saves the
report and broadcasts `report:new` → every user following that line with notifications on
gets an alert → that line's traffic status becomes *modere* (or *perturbe* at 3+ reports
within an hour) → you get reference `WSL-2026-XXXXX` and can follow its status in
Settings → My reports.

**"An admin handles it"**
`/admin` → the dashboard shows 1 pending report → Reports → *Mark as reviewed* → *resolved*
→ an AuditLog entry is written → the line goes back to *fluide* once no pending
disruptive reports are left.

**A real GPS device sends a position**
`PATCH /api/vehicles/:id/position` with header `x-device-key` and body
`{ lng, lat, speedKmh, heading, occupancy }` → the server sends `vehicle:update` to room
`line:<id>` → every open line or vehicle screen moves the marker.

---

## 11. Security and quality measures

- Passwords hashed with bcrypt; tokens are JWTs valid for 30 days; the token is kept in the
  phone's secure storage (SecureStore) on mobile.
- Access levels for public / signed-in / admin / device requests, enforced on the server
  (not just hidden in the UI).
- zod validation on every request body that writes data; clear 400 errors listing each bad field.
- Rate limits on sign-in, reports, GPS updates and the AI assistant.
- `helmet` security headers, configurable CORS, one central error handler.
- Device key compared in constant time.
- Data honesty: traffic status comes only from real reports, demo bus lines are labelled
  "demo", prices are flagged as unverified, and the assistant is told not to make anything up.
- Accessibility: roles and labels on interactive elements, tap targets of at least 44–48 px,
  three text sizes, dark mode, RTL.
- Offline: cached nearby data and line details with a visible "offline" banner.

---

## 12. Known limitations and next steps

| Area | Current state |
|---|---|
| Vehicle positions | Seeded vehicles don't move. They only move when a device posts to `/vehicles/:id/position`; there is no simulator and no real GPS feed connected yet. |
| Bus network | B101–B104 are **demo** routes between real stations, not real TRANSTU lines. |
| Pricing | Placeholder values, `verified: false`. |
| Directions | Direct or one transfer only, between the nearest stops; no walking legs, timetables or multiple transfers. |
| ETA | Straight-line distance ÷ speed, not distance along the route. |
| Stops admin | The API has stop create/update/delete, but there's **no admin screen** for stops yet. |
| Admin lines list | Loaded from the public `/lines` endpoint, which returns **active lines only**, so a deactivated line disappears from the admin list and can't be reactivated there. |
| Reports privacy | `GET /reports` is public and returns descriptions and locations; consider limiting it to admins (keeping a small "my reports by id" endpoint). |
| Notifications | Local only, and only while the app is running and connected to the socket; no server push (Expo push tokens) yet. |
| Quick chips | Home / Work / Recent currently just open Schedules. |
| Assistant model | The controller asks for model `claude-sonnet-5`; check it's a valid, current model id before enabling the feature. |
| Seed | `npm run seed` deletes lines, stops, vehicles and pricing every time it runs. |
