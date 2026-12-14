// Wassalni design tokens for places Tailwind classes can't reach
// (map markers, icon colours, native style props, animation timings).
// Keep in sync with tailwind.config.js.
import type { LineType } from "@/services/api";

export const palette = {
  light: {
    ground: "#F1F2EE",
    stub: "#FFFFFF",
    sunk: "#E7E9E3",
    ink: "#15171C",
    ink2: "#4B5059",
    ink3: "#666B74",
    rule: "#DFE1DB",
    perf: "#C5C9C0",
  },
  dark: {
    ground: "#0C0E11",
    stub: "#16191E",
    sunk: "#1F232A",
    ink: "#EDEFF2",
    ink2: "#AEB4BD",
    ink3: "#8A919B",
    rule: "#2A2F37",
    perf: "#3A4049",
  },
} as const;

export type Scheme = keyof typeof palette;

export const network = {
  bus: { base: "#F5B800", on: "#15171C", tint: "#FDF1CC", night: "#3A2F0A", icon: "bus" },
  metro: { base: "#12804A", on: "#FFFFFF", tint: "#DCF0E4", night: "#0F2C1D", icon: "tram" },
  train: { base: "#1F6CD6", on: "#FFFFFF", tint: "#DCE8FA", night: "#10223F", icon: "train" },
} as const satisfies Record<LineType, { base: string; on: string; tint: string; night: string; icon: string }>;

export const state = {
  alert: "#D23A1E",
  warn: "#A86400",
  ok: "#12804A",
} as const;

// Motion: short, exponential ease-out; everything collapses to instant under
// the OS "reduce motion" setting (see useMotion).
export const motion = {
  fast: 140,
  base: 220,
  slow: 320,
  spring: { damping: 22, stiffness: 260, mass: 0.9 },
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const MIN_TOUCH = 48;
