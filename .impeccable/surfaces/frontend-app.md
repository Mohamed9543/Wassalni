---
version: 1
slug: "frontend-app"
primary_target: "frontend/app"
related_targets: []
---

# Surface brief: Wassalni app (rider app + admin)

Scope: every rider screen (map, explore, departures, journey planner, line, vehicle, report, assistant, alerts, profile/settings, auth) and the admin back-office. Mode: Operate. Platform: Android first (Expo), also iOS and web; admin on desktop web.
Audience/job: daily Tunis commuters who need the next live departure on their line and its status at a glance, outdoors, one-handed. Admins process reports and manage the fleet.
Constraints: keep every feature, API and socket contract, all 4 languages with real RTL, and data honesty (demo/unverified labels; ETAs are live estimates, never schedules). No photo upload, no voice.

## Direction contract
THESIS: A departure is a ticket. Every live arrival is printed as a Tunis transit stub: the line on a coloured end, a perforation, the countdown in big carbon digits. This replaces the category's floating-card-over-map dashboard.
OWN-WORLD: A cool, daylight ticket-stock ground (#F2F3EF; not cream) with pure-white stubs, carbon ink, and network stock colours used as real wayfinding: TRANSTU yellow, metro green, SNCFT blue. Disruption vermilion is held back for problems only. Readex Pro (Arabic+Latin, made for readability) for the UI; JetBrains Mono only for ETAs, times and serial numbers. Perforated dividers, a punched hole for followed lines, and a printed serial on report receipts. Dark theme = night carbon stock.
STORY: Open the app → the next departures near you are already printed as stubs over the map → tap one for the line or vehicle → follow it (punch) → get alerted when riders report trouble → report a problem and keep its receipt.
FIRST VIEWPORT: Full-bleed map; a search pill at the top ("Where to?") with an assistant button; network filter chips; a bottom sheet whose top shows the reversed carbon plate "Next departure" stub (line, direction, ETA in digits), then a rack of stubs; a standard Material navigation bar with 5 destinations (Map, Explore, Departures, Alerts, Profile).
FORM: Ticket stub (grounded list position 4: Transtu/SNCFT ticket stubs). seed:dcb1dbb8c245ec97. Raises: from datamatics, strict tabular right-aligned numeric columns in one numeric face; from Emigre, a disciplined 5-step type scale; from the goods catalog, fixed identity furniture per line everywhere; from the acetate manual, the line header as a full-strength field of its network hue; from the timetable rack, exactly one reversed plate per screen, for the next departure.
FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
