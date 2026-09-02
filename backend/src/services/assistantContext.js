const Line = require("../models/Line");
const Vehicle = require("../models/Vehicle");
const Report = require("../models/Report");
const { computeTrafficStatus } = require("../utils/trafficStatus");

// Builds a compact, factual snapshot of the live network so the assistant
// answers from real current data instead of general (and likely wrong)
// knowledge about Tunisian transit. Nothing here is fabricated: if a line
// has no active vehicles, that's stated plainly rather than guessed.
async function buildNetworkContext() {
  const lines = await Line.find({ active: true }).select("-path");

  const snapshot = await Promise.all(
    lines.map(async (line) => {
      const [activeVehicles, trafficStatus, recentReports] = await Promise.all([
        Vehicle.countDocuments({ line: line._id, status: { $ne: "out_of_service" } }),
        computeTrafficStatus(line._id),
        Report.find({
          line: line._id,
          status: "pending",
          createdAt: { $gte: new Date(Date.now() - 60 * 60 * 1000) },
        })
          .select("type description createdAt")
          .limit(5),
      ]);

      return {
        number: line.number,
        type: line.type,
        name: line.name.fr,
        activeVehicles,
        trafficStatus,
        recentReports: recentReports.map((r) => ({ type: r.type, description: r.description })),
      };
    })
  );

  return snapshot;
}

function formatContextForPrompt(snapshot) {
  if (snapshot.length === 0) {
    return "Aucune ligne active dans la base de donnees actuellement.";
  }

  return snapshot
    .map((line) => {
      const reports =
        line.recentReports.length > 0
          ? line.recentReports.map((r) => `${r.type}${r.description ? ` (${r.description})` : ""}`).join(", ")
          : "aucun";
      return [
        `Ligne ${line.number} (${line.type}) - ${line.name}`,
        `  vehicules actifs: ${line.activeVehicles}`,
        `  etat du trafic: ${line.trafficStatus}`,
        `  signalements recents (derniere heure): ${reports}`,
      ].join("\n");
    })
    .join("\n\n");
}

module.exports = { buildNetworkContext, formatContextForPrompt };
