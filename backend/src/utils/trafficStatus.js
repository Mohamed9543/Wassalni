const Report = require("../models/Report");

const WINDOW_MS = 60 * 60 * 1000; // 1 hour
const DISRUPTIVE_TYPES = ["delay", "breakdown", "stop_inaccessible", "accident"];

// Derives a traffic-status label from real, recent community reports on a
// line - never a simulated/fabricated traffic feed. With few or no reports it
// reads as "fluide", which is an honest default (absence of signal), not a
// claim that conditions were actively verified.
async function computeTrafficStatus(lineId) {
  const since = new Date(Date.now() - WINDOW_MS);
  const count = await Report.countDocuments({
    line: lineId,
    type: { $in: DISRUPTIVE_TYPES },
    status: "pending",
    createdAt: { $gte: since },
  });

  if (count >= 3) return "perturbe";
  if (count >= 1) return "modere";
  return "fluide";
}

module.exports = { computeTrafficStatus };
