# Product

<!-- impeccable:product-schema 1 -->

## Platform

android

(One Expo / React Native codebase. The primary target is Android phones. The same app also ships to iOS and as a web build, which is secondary for riders. The admin back-office is used mainly on desktop web.)

## Users
- **Primary: daily Tunis commuters.** They ride the same metro, bus or TGM lines most days. They usually check standing at a stop or walking to one, in bright sunlight on a mid-range Android phone, often with one hand. Their job is to know when the next vehicle on their line comes, whether it's running normally, and how full it is, in as few taps as possible.
- **Secondary: network admins/operators.** On desktop web they manage lines and vehicles, handle rider incident reports, manage user roles, and review an audit trail.

## Product Purpose
Wassalni (وصّلني, "take me there") is a public-transport companion for Tunisia: nearby vehicles and stops, live vehicle positions over WebSocket, estimated arrival times, A→B route search (direct or one transfer), occupancy levels, community incident reports that set each line's traffic status, alerts on favourite lines, and an AI assistant that answers only from live network data. Success means a regular rider gets the next departure on their line, and whether it's disrupted, within seconds of opening the app.

## Positioning
It's built on the real Tunis network (6 light-metro lines, the TGM, real station coordinates), in Arabic, Tunisian Darija, French and English with proper RTL. Line status comes from riders' own recent reports rather than a fabricated feed, and the app never presents unconfirmed data as official.

## Operating Context
- Riders: on the street, at stations, in vehicles; bright outdoor light; flaky mobile data (the app keeps an offline cache and shows a banner when using it).
- Admins: desktop browser; screens wider than 860 px get a sidebar, narrower ones a drawer.
- Live data: Socket.io rooms per line (`vehicle:update`), plus a global `report:new` broadcast.

## Capabilities and Constraints
- Stack (existing, keep): Expo SDK 51, expo-router, NativeWind (Tailwind), react-i18next, react-native-maps (native) / Leaflet (web); Express + MongoDB + Socket.io backend.
- Must keep: every existing feature, API contract, auth, sockets, maps, all 4 languages and RTL.
- Line-type wayfinding colours follow the real operators: bus = TRANSTU yellow, metro = Tunis light-metro green, train/TGM = SNCFT blue.
- Vehicle positions only move when a GPS device posts them. ETA is straight-line distance ÷ speed. Directions handle direct or one-transfer routes only. There's no timetable data, so departure times are always live ETAs, never scheduled times.
- No photo attachments on reports (decided: skip for now; no backend storage changes).
- No voice input (not supported by the current stack).

## Brand Commitments
- Name: Wassalni / وصّلني.
- Data honesty is part of the brand: demo bus lines are labelled "demo", pricing is shown as "unverified", traffic status is derived from real reports, and the assistant must not make things up.

## Evidence on Hand
- Real network data: seeded from the real Tunis metro stations (66 stops), lines M1–M6 and TGM (`backend/src/seed/seed.js`).
- Demo data, to be labelled as such: bus lines B101–B104, random vehicle occupancy, placeholder pricing.
- No testimonials, ridership figures or operator partnerships. Do not invent any.

## Product Principles
1. Next departure first: the answer a regular rider needs is never more than one glance away.
2. Honest by default: every number shown is real, derived, or clearly labelled as demo or unverified.
3. Readable in the street: designed for sunlight, one hand and a moving rider.
4. Four languages are first-class: Arabic and Darija are designed for RTL, not mirrored afterwards.
5. Calm under disruption: problems are stated plainly and specifically, without alarmism.

## Accessibility & Inclusion
- Three app-wide text sizes, light/dark/system theme, screen-reader labels and roles, touch targets of at least 44–48 px, full RTL for Arabic and Darija, and respect for reduced-motion settings.
