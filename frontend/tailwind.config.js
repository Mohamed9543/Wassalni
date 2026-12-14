/** @type {import('tailwindcss').Config} */
// Wassalni design tokens — "Ticket stub" world.
// Daylight ticket-stock ground, pure-white stubs, carbon ink, and the three
// real network stock colours doing wayfinding work. Vermilion is held back
// for problems only. Keep these in sync with src/design/tokens.ts.
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  // NativeWind's web runtime drives dark mode by toggling a class on <html>;
  // Tailwind's default "media" strategy conflicts with that and crashes.
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: ["ReadexPro_400Regular"],
        "sans-medium": ["ReadexPro_500Medium"],
        "sans-semibold": ["ReadexPro_600SemiBold"],
        "sans-bold": ["ReadexPro_700Bold"],
        mono: ["JetBrainsMono_500Medium"],
        "mono-bold": ["JetBrainsMono_700Bold"],
      },
      // 5-step scale (+ the ETA numeral). rem-based so the app-wide text-size
      // setting (FontScaleContext) scales every step together.
      fontSize: {
        caption: ["0.8125rem", { lineHeight: "1.125rem" }],
        label: ["0.9286rem", { lineHeight: "1.2857rem" }],
        body: ["1.0714rem", { lineHeight: "1.5rem" }],
        title: ["1.2857rem", { lineHeight: "1.7143rem" }],
        headline: ["1.7143rem", { lineHeight: "2.1429rem" }],
        display: ["2.2857rem", { lineHeight: "2.5714rem" }],
        eta: ["2rem", { lineHeight: "2.1rem" }],
      },
      colors: {
        // Light (daylight stock)
        ground: "#F1F2EE",
        stub: "#FFFFFF",
        sunk: "#E7E9E3",
        ink: "#15171C",
        "ink-2": "#4B5059",
        "ink-3": "#666B74",
        rule: "#DFE1DB",
        perf: "#C5C9C0",
        // Dark (night carbon stock)
        night: "#0C0E11",
        "night-stub": "#16191E",
        "night-sunk": "#1F232A",
        "night-ink": "#EDEFF2",
        "night-ink-2": "#AEB4BD",
        "night-ink-3": "#8A919B",
        "night-rule": "#2A2F37",
        // Network stock colours (wayfinding — never decoration)
        bus: "#F5B800",
        "bus-tint": "#FDF1CC",
        "bus-night": "#3A2F0A",
        metro: "#12804A",
        "metro-tint": "#DCF0E4",
        "metro-night": "#0F2C1D",
        train: "#1F6CD6",
        "train-tint": "#DCE8FA",
        "train-night": "#10223F",
        // States
        alert: "#D23A1E",
        "alert-tint": "#FBE2DC",
        "alert-night": "#3A160F",
        warn: "#A86400",
        "warn-tint": "#FBEBCF",
        "warn-night": "#3A2A0C",
        ok: "#12804A",
        "ok-tint": "#DCF0E4",
        "ok-night": "#0F2C1D",
      },
      borderRadius: {
        stub: "14px",
        plate: "18px",
        sheet: "26px",
      },
    },
  },
  plugins: [],
};
