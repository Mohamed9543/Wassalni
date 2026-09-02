const Stop = require("../models/Stop");
const Line = require("../models/Line");
const { haversineDistanceKm } = require("./eta");

const NEAREST_STOP_MAX_METERS = 1500;

async function findNearestStop(coords) {
  return Stop.findOne({
    location: {
      $near: {
        $geometry: { type: "Point", coordinates: coords },
        $maxDistance: NEAREST_STOP_MAX_METERS,
      },
    },
  });
}

function legSummary(line, boardStop, alightStop, allStops) {
  const boardIndex = allStops.findIndex((s) => String(s) === String(boardStop._id));
  const alightIndex = allStops.findIndex((s) => String(s) === String(alightStop._id));
  const stopCount = Math.abs(alightIndex - boardIndex);
  return {
    line: { _id: line._id, number: line.number, type: line.type, name: line.name, color: line.color },
    boardStop: { _id: boardStop._id, name: boardStop.name, location: boardStop.location },
    alightStop: { _id: alightStop._id, name: alightStop.name, location: alightStop.location },
    stopCount,
  };
}

// Honest, limited router: resolves the nearest real stop to each point, then
// looks for (1) a direct line covering both stops, or (2) a single transfer
// through a stop shared by two lines. This is not a full multimodal engine -
// callers get a `type` field ("direct" | "transfer") so the UI can be clear
// about what was actually computed, not imply a richer planner than exists.
async function findDirections(fromCoords, toCoords) {
  const [fromStop, toStop] = await Promise.all([findNearestStop(fromCoords), findNearestStop(toCoords)]);

  if (!fromStop || !toStop) {
    return { type: "unavailable", reason: "no_nearby_stop", fromStop, toStop };
  }

  if (String(fromStop._id) === String(toStop._id)) {
    return { type: "unavailable", reason: "same_stop", fromStop, toStop };
  }

  const candidateLines = await Line.find({
    active: true,
    stops: { $in: [fromStop._id, toStop._id] },
  });

  const directLine = candidateLines.find(
    (line) =>
      line.stops.some((s) => String(s) === String(fromStop._id)) &&
      line.stops.some((s) => String(s) === String(toStop._id))
  );

  if (directLine) {
    return {
      type: "direct",
      legs: [legSummary(directLine, fromStop, toStop, directLine.stops)],
    };
  }

  const fromLines = candidateLines.filter((line) => line.stops.some((s) => String(s) === String(fromStop._id)));
  const toLines = candidateLines.filter((line) => line.stops.some((s) => String(s) === String(toStop._id)));

  for (const fromLine of fromLines) {
    for (const toLine of toLines) {
      if (String(fromLine._id) === String(toLine._id)) continue;
      const sharedStopId = fromLine.stops.find((s) => toLine.stops.some((s2) => String(s2) === String(s)));
      if (sharedStopId) {
        const transferStop = await Stop.findById(sharedStopId);
        if (!transferStop) continue;
        return {
          type: "transfer",
          legs: [
            legSummary(fromLine, fromStop, transferStop, fromLine.stops),
            legSummary(toLine, transferStop, toStop, toLine.stops),
          ],
        };
      }
    }
  }

  return { type: "unavailable", reason: "no_route_found", fromStop, toStop };
}

module.exports = { findDirections, findNearestStop, haversineDistanceKm };
