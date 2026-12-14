// Network stock colours: TRANSTU bus yellow, Tunis light-metro green,
// SNCFT blue. Source of truth is src/design/tokens.ts.
import { network } from "@/design/tokens";

export const COLORS = {
  busYellow: network.bus.base,
  metroGreen: network.metro.base,
  trainBlue: network.train.base,
  ink: "#15171C",
} as const;

export function colorForLineType(type: "bus" | "metro" | "train") {
  return network[type].base;
}

export function iconForLineType(type: "bus" | "metro" | "train") {
  return network[type].icon;
}
