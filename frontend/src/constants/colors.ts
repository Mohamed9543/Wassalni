// Couleurs alignees sur la livree reelle des transports tunisiens :
// bus TRANSTU (jaune), metro leger de Tunis (vert), train SNCFT (bleu).
export const COLORS = {
  busYellow: "#F6C81B",
  metroGreen: "#2E8B47",
  trainBlue: "#1C75BC",
  ink: "#101010",
} as const;

export function colorForLineType(type: "bus" | "metro" | "train") {
  switch (type) {
    case "metro":
      return COLORS.metroGreen;
    case "train":
      return COLORS.trainBlue;
    default:
      return COLORS.busYellow;
  }
}

export function iconForLineType(type: "bus" | "metro" | "train") {
  switch (type) {
    case "metro":
      return "tram";
    case "train":
      return "train";
    default:
      return "bus";
  }
}
