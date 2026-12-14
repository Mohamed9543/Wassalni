---
name: Wassalni
description: Tunis public-transport companion where every live departure is printed as a ticket stub.
colors:
  ground: "#F1F2EE"
  stub: "#FFFFFF"
  sunk: "#E7E9E3"
  ink: "#15171C"
  ink-2: "#4B5059"
  ink-3: "#666B74"
  rule: "#DFE1DB"
  perf: "#C5C9C0"
  night: "#0C0E11"
  night-stub: "#16191E"
  night-sunk: "#1F232A"
  night-ink: "#EDEFF2"
  night-ink-2: "#AEB4BD"
  night-ink-3: "#8A919B"
  night-rule: "#2A2F37"
  night-perf: "#3A4049"
  bus: "#F5B800"
  bus-tint: "#FDF1CC"
  bus-night: "#3A2F0A"
  metro: "#12804A"
  metro-tint: "#DCF0E4"
  metro-night: "#0F2C1D"
  train: "#1F6CD6"
  train-tint: "#DCE8FA"
  train-night: "#10223F"
  alert: "#D23A1E"
  alert-tint: "#FBE2DC"
  alert-night: "#3A160F"
  alert-on-night: "#FF8A73"
  warn: "#A86400"
  warn-signal: "#C77A00"
  warn-tint: "#FBEBCF"
  warn-night: "#3A2A0C"
  warn-on-night: "#F2B45A"
  ok: "#12804A"
  ok-tint: "#DCF0E4"
  ok-night: "#0F2C1D"
  ok-on-night: "#5FD497"
typography:
  display:
    fontFamily: "Readex Pro, system-ui, sans-serif"
    fontSize: "2.2857rem"
    fontWeight: 700
    lineHeight: "2.5714rem"
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Readex Pro, system-ui, sans-serif"
    fontSize: "1.7143rem"
    fontWeight: 600
    lineHeight: "2.1429rem"
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Readex Pro, system-ui, sans-serif"
    fontSize: "1.2857rem"
    fontWeight: 600
    lineHeight: "1.7143rem"
  body:
    fontFamily: "Readex Pro, system-ui, sans-serif"
    fontSize: "1.0714rem"
    fontWeight: 400
    lineHeight: "1.5rem"
  body-strong:
    fontFamily: "Readex Pro, system-ui, sans-serif"
    fontSize: "1.0714rem"
    fontWeight: 500
    lineHeight: "1.5rem"
  label:
    fontFamily: "Readex Pro, system-ui, sans-serif"
    fontSize: "0.9286rem"
    fontWeight: 500
    lineHeight: "1.2857rem"
  caption:
    fontFamily: "Readex Pro, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: "1.125rem"
  eta:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "2rem"
    fontWeight: 700
    lineHeight: "2.1rem"
    fontFeature: "tnum"
  eta-plate:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "2.75rem"
    fontWeight: 700
    lineHeight: "2.9rem"
    fontFeature: "tnum"
  serial:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.9286rem"
    fontWeight: 700
    lineHeight: "1.2857rem"
    letterSpacing: "0.05em"
rounded:
  badge-sm: "6px"
  badge-md: "8px"
  tile: "12px"
  stub: "14px"
  control: "16px"
  plate: "18px"
  sheet: "26px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  xxl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.stub}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "48px"
  button-primary-lg:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.stub}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.control}"
    padding: "0 24px"
    height: "56px"
  button-secondary:
    backgroundColor: "{colors.stub}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "48px"
  button-danger:
    backgroundColor: "{colors.alert}"
    textColor: "{colors.stub}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "48px"
  chip:
    backgroundColor: "{colors.stub}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 16px"
    height: "40px"
  chip-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.stub}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 16px"
    height: "40px"
  search-field:
    backgroundColor: "{colors.stub}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "48px"
  stub:
    backgroundColor: "{colors.stub}"
    textColor: "{colors.ink}"
    rounded: "{rounded.stub}"
    height: "76px"
  stub-line-end:
    typography: "{typography.title}"
    width: "64px"
  departure-plate:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.stub}"
    rounded: "{rounded.plate}"
    padding: "16px"
  line-badge-md:
    typography: "{typography.label}"
    rounded: "{rounded.badge-md}"
    padding: "0 8px"
    height: "32px"
  status-pill-ok:
    backgroundColor: "{colors.ok-tint}"
    textColor: "{colors.ok}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: "0 10px"
    height: "24px"
  status-pill-warn:
    backgroundColor: "{colors.warn-tint}"
    textColor: "{colors.warn}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: "0 10px"
    height: "24px"
  status-pill-alert:
    backgroundColor: "{colors.alert-tint}"
    textColor: "{colors.alert}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: "0 10px"
    height: "24px"
  sheet:
    backgroundColor: "{colors.stub}"
    rounded: "{rounded.sheet}"
  nav-indicator-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.stub}"
    rounded: "{rounded.full}"
    height: "32px"
    width: "56px"
  admin-sidebar:
    backgroundColor: "{colors.night}"
    textColor: "{colors.night-ink-2}"
    width: "248px"
---

# Design System: Wassalni

## Overview
**Creative North Star: "The Ticket Stub"**

A departure is a ticket. Every live arrival is printed as a Tunis transit stub: the line on a coloured end, a perforated tear line, the countdown in big carbon digits. The ground is cool daylight ticket stock, the stubs are pure white, the ink is carbon, and the only saturated colours are the three real network stocks (TRANSTU yellow, light-metro green, SNCFT blue) doing wayfinding work. Night mode is the same ticket printed on carbon stock, not an inverted dashboard.

The system is built for Operate mode: a commuter at a stop in bright sun, one hand, a mid-range Android phone, wanting the next departure on their line in one glance. That is why the numerals are mono and tabular, why one reversed carbon plate per screen carries the next departure, why touch targets sit at 48px, and why motion is short and never decorative. The admin back-office is the same stock framed by an always-dark carbon console sidebar.

Honesty is visual, not just copy. ETAs are live estimates and say so; demo bus lines and demo occupancy are labelled; admin figures come only from real endpoints. The system rejects the category default of floating glass cards over a map, cream "warm" grounds, and decorative gradient accents.

**Key Characteristics:**
- Cool ticket-stock ground, white stubs, carbon ink; night carbon stock in dark mode.
- Network colour is identity furniture: the same hue marks a line on badges, stub ends, map markers, polylines and the line header.
- Exactly one reversed carbon plate per screen, for the next departure.
- Readex Pro for every word (Arabic and Latin); JetBrains Mono only for ETAs, times, counts and serials.
- Perforation, punched hole and printed serial are the world's native devices.
- Vermilion appears only when something is wrong.

## Colors
A neutral, cool, low-chroma stock carries the interface; colour is spent only on network identity and on state.

### Primary
- **Carbon Ink** (#15171C): text, primary buttons, selected chips, the active nav indicator, and the reversed Departure Plate. In night mode it swaps to **Night Ink** (#EDEFF2) and the plate becomes a light plate on carbon.

### Network (wayfinding)
- **TRANSTU Yellow** (#F5B800, text on it #15171C): bus lines. Tint #FDF1CC, night #3A2F0A.
- **Metro Green** (#12804A, text on it #FFFFFF): Tunis light-metro lines M1 to M6. Tint #DCF0E4, night #0F2C1D.
- **SNCFT Blue** (#1F6CD6, text on it #FFFFFF): the TGM / train. Tint #DCE8FA, night #10223F.

### State
- **Disruption Vermilion** (#D23A1E): perturbed traffic, high occupancy, pending reports, unread badges, destructive actions, report failure. Tint #FBE2DC, night #3A160F, text on night #FF8A73.
- **Caution Amber** (#A86400 text, #C77A00 signal dot and meter bars): moderate traffic, offline note, reviewed reports. Tint #FBEBCF, night #3A2A0C, text on night #F2B45A.
- **Running Green** (#12804A): fluid traffic, the Live tag, resolved reports, low occupancy. Tint #DCF0E4, night #0F2C1D, text on night #5FD497. It shares its value with Metro Green; context (a dot-and-word pill versus a line end) keeps them apart.

### Neutral
- **Ticket Stock** (#F1F2EE): screen ground. Night: **Carbon Stock** (#0C0E11).
- **Stub White** (#FFFFFF): stubs, panels, sheet, nav bar, fields. Night: #16191E.
- **Sunk** (#E7E9E3): segmented track, icon tiles, skeletons, pressed list rows. Night: #1F232A.
- **Ink 2** (#4B5059) secondary text and inactive icons; **Ink 3** (#666B74) tertiary text, placeholders, units. Night: #AEB4BD and #8A919B.
- **Rule** (#DFE1DB): 1px borders and row dividers. Night: #2A2F37.
- **Perf** (#C5C9C0): perforation dashes and the sheet handle. Night: #3A4049.

### Named Rules
**The Vermilion Is a Problem Rule.** #D23A1E appears only to signal something wrong or destructive. If the screen is calm, no vermilion is visible.

**The Network Colour Is Wayfinding Rule.** Yellow, green and blue mean bus, metro and TGM, everywhere and only that. They are never used for status, charts, decoration or brand accents.

**The Pair Rule.** Every neutral is written as a light/night pair (`bg-stub dark:bg-night-stub`) through the `cls` recipes in `src/ui/foundation.ts`; a lone light-only hex is a dark-mode bug.

## Typography
**UI Font:** Readex Pro (400, 500, 600, 700), one family for Arabic and Latin, chosen for street readability.
**Numeral Font:** JetBrains Mono (500, 700) with tabular figures, only for ETAs, clock times, counts, report references and dates on receipts.

Sizes are rem so the app-wide text-size setting (normal 1.0, large 1.15, extra-large 1.3) scales every step together by moving NativeWind's base rem. On native the base is 14px, so body renders at 15px, title 18px, headline 24px, display 32px.

### Hierarchy
- **Display** (700, 2.2857rem / 2.5714rem, tight tracking): rare screen-level hero text.
- **Headline** (600, 1.7143rem / 2.1429rem, tight tracking): screen titles in `ScreenHeader` and `AdminHeader`.
- **Title** (600, 1.2857rem / 1.7143rem): section titles, stub line numbers, plate line name, dialog titles.
- **Body** (400, 1.0714rem / 1.5rem) and **Body Strong** (500): list row titles, field text, stop and direction names.
- **Label** (500, 0.9286rem / 1.2857rem): buttons, chips, subtitles, field labels.
- **Caption** (500, 0.8125rem / 1.125rem): pills, units, timestamps, nav labels, honesty notes.
- **ETA** (JetBrains Mono 700, 2rem / 2.1rem, tabular): the countdown on stubs; **ETA Plate** (2.75rem / 2.9rem) only inside the Departure Plate. Minutes of 1 or less print the word "now", uppercase, in mono.
- **Serial** (JetBrains Mono 700, label size, wide tracking): report references on the receipt.

### Named Rules
**The One Numeric Face Rule.** Every live number (ETA, count, time, reference) is JetBrains Mono with tabular figures, right-aligned in its slot so columns line up digit for digit. Words are never set in mono.

## Layout
- **Phone first.** Screen gutters are 16px (`px-4`); stacks use 8 to 12px gaps between stubs and 12px inside sections; panels pad 16px.
- **Spacing scale** (4, 8, 12, 16, 24, 32): every gap in the kit is one of these steps.
- **Touch targets** are 48px minimum (buttons, icon buttons, fields, search); chips are 40px with 6px vertical hit slop; list rows are at least 56px; the nav bar items at least 56px tall.
- **Map home.** Full-bleed map, search pill and assistant button at the top, network filter chips, a bottom sheet whose peek holds the Departure Plate, then a rack of stubs.
- **Navigation.** Five destinations (Map, Explore, Departures, Alerts, Profile): a bottom bar on phones, an 88px side rail at 900px and wider.
- **Admin.** A 248px always-dark sidebar at wide widths (drawer of 268px below 860px), content capped at 1200px with 32px side padding on desktop, 16px on narrow screens. Stat cards wrap at roughly two per row on narrow and four per row on wide screens.

## Elevation & Depth
Mostly flat paper: depth comes from the white stub sitting on the cooler ground with a 1px rule, plus two soft, ink-tinted shadows.

**Shadow Vocabulary**
- **stub** (`0 1px 3px rgba(21,23,28,0.06)`, Android elevation 1): stubs, panels, search field, raised icon buttons, the active segment.
- **float** (`0 6px 16px rgba(21,23,28,0.12)`, Android elevation 6): the bottom sheet, the Departure Plate, the Confirm dialog.

**The Two Shadows Rule.** Only `SHADOW.stub` and `SHADOW.float` exist. No hard offset shadows, no glow, no blur-glass.

## Shapes
Ticket corners: gently rounded, never pill-shaped containers.
- Stubs and panels 14px, the Departure Plate and Confirm dialog 18px, the sheet top 26px.
- Buttons, fields, search and icon buttons 16px; segmented items, icon tiles and large badges 12px; medium badges 8px, small 6px.
- Chips, status pills, nav indicator and dots are fully round.
- **The perforation**: a 14px column of six 1.5 x 5px dashes in Perf colour, with a 14px half-moon notch of ground colour cut at top and bottom, always between a coloured end and a body.
- **The punch**: a 10px ground-coloured hole at the top end corner of a stub's coloured end marks a followed line.
- Receipts use a dashed rule above the reference line.

## Components

### Stub (signature)
The departure as a ticket. A 64px coloured line end (network icon at 15px and the line number in Title bold, both in the network's on-colour), the Perforation, then a white body (min 76px tall, 12px vertical padding) with the stop or direction and a trailing `Eta`. 14px radius, 1px rule, stub shadow. Pressable stubs dip to 85% opacity and 0.99 scale and fire a selection haptic. `punched` adds the hole for followed lines. The report receipt reuses the same anatomy with a check mark on the end and a mono serial.

### Departure Plate (signature)
The one reversed plate per screen: carbon (night: light ink) at 18px radius with the float shadow, an 8px network-colour strip on the start edge, a live dot and heading in caption, a medium LineBadge with the line name in Title, the place in Label at 75% opacity, and the ETA Plate numeral on the end. Used once on the map sheet peek and once on Departures.

### Perforation
See Shapes. Decorative, hidden from screen readers.

### LineBadge
The line number on its network colour in Readex Pro bold. Small 24px (6px radius), medium 32px (8px), large 48px (12px); minimum widths 34, 44 and 60px. Same badge on map markers, rows, plates and the admin.

### Eta
Mono bold tabular minutes with a mono caption unit ("min") below, right-aligned; "now" at 1 minute or less; an en dash in Ink 3 when unknown. Always carries an accessible label ("Arriving in N min").

### StatusPill and LiveTag
24px round pill: tint background, 6px dot, caption text. Fluid = green, moderate = amber, perturbed = vermilion. The Live tag is the green variant. Explore shows a pill only when traffic is not fluid.

### OccupancyMeter
Five rising bars (4px wide, 8px base +1.6px per step; compact 3px and 6px) with 2px gaps and the level word in caption. Filled bars are green for empty/low, amber for medium, vermilion for high/full; unfilled bars use Rule.

### Buttons
Primary carbon with white text, secondary white with a rule border, ghost transparent, danger vermilion with white text. 48px (md, label text) or 56px (lg, body text), 16px radius, 20px icon with 8px gap. Press: 80% opacity and 0.98 scale plus a selection haptic. Disabled at 40% opacity; loading swaps the icon for a spinner and sets busy.

### Chips and Segmented
Chips are 40px round, white with rule border; selected chips go carbon. A network chip carries a 10px dot in its network colour. Segmented is a sunk 16px track with 4px inset and 40px items; the active item is white with the stub shadow.

### Inputs
`SearchField` and `Field`: 48px, white, rule border, 16px radius, Body text in Ink, Ink 3 placeholder, ink caret, text aligned to the reading direction. Field labels in Label / Ink 2 above, 6px gap.

### Lists and Panels
`Panel` is a stub-white card (14px, rule, stub shadow). `ListRow` is 56px minimum with a 36px sunk icon tile, Body Strong title, caption subtitle, a direction-aware chevron, and a rule divider except on the last row; pressed rows go Sunk.

### Sheet
Map bottom sheet with two detents, fixed height, moved by translateY only. 26px top radius, rule top border, float shadow. The 40 x 6px Perf handle is a real button that toggles the detent with a light impact haptic. First placement is instant.

### Confirm
Cross-platform modal: fade-in scrim of carbon at 55%, a 400px max-width white dialog at 18px radius with the float shadow, Title and Body, secondary Cancel and primary or danger Confirm aligned to the end. A confirmed destructive action fires one light impact haptic.

### Navigation bar
Material 3 style: 32 x 56px round indicator, carbon when active with a filled icon, outline icon in Ink 2 otherwise, caption label below (semibold when active). Unread alerts show a vermilion count badge with a 2px stub-coloured ring.

### Feedback
Skeletons are Sunk blocks at the stub radius breathing between 100% and 55% opacity over 900ms. Empty states center a 56px sunk icon tile, a Title, a Label body (max 300px) and an optional secondary button. The offline note is an amber tint strip with a cloud-off icon. "Updated N s ago" ticks once per second in caption, tabular.

### Admin shell
Always-dark carbon sidebar (#0C0E11, rule #1F232A) with a "w" monogram tile, 44px nav items (active = #1F232A fill and Night Ink semibold text), a vermilion mono count badge for pending reports, and a footer with back-to-app, the user and a logout control in #FF8A73. Pages open with `AdminHeader` (Headline title, Label description, raised icon buttons for refresh and, on narrow screens, the menu). `StatCard` is a Panel with a Label caption, a 32px icon tile (alert tint when the figure is a problem) and the figure in mono bold 1.75rem tabular.

## Do's and Don'ts

### Do:
- **Do** print every live departure as a Stub: network end, Perforation, body, right-aligned mono ETA.
- **Do** use exactly one Departure Plate per screen, for the next departure only. It has the same anatomy as a Stub (full network end, Perforation, body), reversed to carbon, with no eyebrow caption: "Next departure" is spoken through its accessibility label.
- **Do** show the plate plus the next two stubs in the map sheet's collapsed peek, so departures are visible without opening it.
- **Do** mark a followed line as punched: the hole in each Stub's coloured end and beside the numeral in the line header.
- **Do** pass `surface="stub"` to a Stub or Plate that sits on a white panel or sheet, so the perforation notches match what is behind them.
- **Do** set ETAs, times, counts and serials in JetBrains Mono with tabular figures, and everything else in Readex Pro.
- **Do** pair every surface and text colour with its night value through the `cls` recipes.
- **Do** label ETAs as live estimates: `Eta` always prints "min · est." and reads "about N minutes, estimated"; it never shows "now". Seeded "(demo)" line names pass through `splitDemo()` so `DemoTag` renders outside the truncated name (`LineName`, `DeparturePlate`). Occupancy is labelled as demo data.
- **Do** use logical edges (`start`, `end`, `ms`, `pe`, `border-e`) and pass directional icons through `fwd()` so chevrons and arrows flip in Arabic and Darija. On web the language switch sets `document.documentElement.dir`; on native it goes through `I18nManager.forceRTL`.
- **Do** keep press feedback immediate (opacity 80% and scale 0.98 on press-in) and fire one haptic per commit: selection for picks, light impact for state changes (follow, sheet detent, confirmed destructive action), success or error for submit outcomes.
- **Do** collapse motion under the OS reduce-motion setting: sheet moves instantly, skeletons and typing dots stop, stack transitions fade.
- **Do** show only real figures in the admin, sourced from `/admin/stats` and `/admin/audit-logs`.

### Don't:
- **Don't** use vermilion (#D23A1E) for anything that is not a problem or a destructive action.
- **Don't** use network yellow, green or blue for status, charts, highlights or decoration.
- **Don't** animate tab switches; peers switch instantly.
- **Don't** present an ETA as a scheduled time or a demo figure as official.
- **Don't** invent trends, percentages or placeholder stats in the admin.
- **Don't** add shadows beyond `stub` and `float`, glass blur, or gradients.
- **Don't** hard-code `left`/`right` margins or unmirrored arrow icons.
- **Don't** set prose in JetBrains Mono or numerals in the proportional face.
