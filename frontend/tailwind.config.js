/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  // NativeWind's web runtime drives dark mode by toggling a class on <html>;
  // Tailwind's default "media" strategy conflicts with that and crashes.
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: ["SpaceGrotesk_400Regular"],
        "sans-medium": ["SpaceGrotesk_500Medium"],
        "sans-bold": ["SpaceGrotesk_700Bold"],
        mono: ["JetBrainsMono_400Regular"],
        "mono-bold": ["JetBrainsMono_700Bold"],
      },
      colors: {
        // Design system: cream/ink base, lime accent, orange for alerts/report,
        // blue for the live route/trip line on the map.
        ink: "#101010",
        paper: "#FBFAF7",
        canvas: "#E8E5DE",
        night: "#0E0E0E",
        "night-surface": "#141414",
        "night-line": "#2C2C2C",
        muted: "#7C776F",
        hair: "#E4E0D8",
        lime: "#D7F25B",
        orange: "#FF5C38",
        route: "#2D6BFF",
      },
    },
  },
  plugins: [],
};
