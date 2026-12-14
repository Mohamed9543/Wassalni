const Stop = require("../models/Stop");
const Line = require("../models/Line");
const Vehicle = require("../models/Vehicle");
const { estimateEtaMinutes } = require("../utils/eta");

const MAX_RADIUS_METERS = 1200;
const MAX_STOPS = 20;

async function listNearbyStops(req, res, next) {
  try {
    const { lng, lat, radius } = req.query;
    if (!lng || !lat) {
      return res.status(400).json({ message: "lng and lat query params are required" });
    }

    const userCoords = [Number(lng), Number(lat)];

    const stops = await Stop.find({
      location: {
        $near: {
          $geometry: { type: "Point", coordinates: userCoords },
          $maxDistance: Number(radius) || MAX_RADIUS_METERS,
        },
      },
    }).limit(MAX_STOPS);

    const results = await Promise.all(
      stops.map(async (stop) => {
        const { distanceKm } = estimateEtaMinutes(userCoords, stop.location.coordinates);

        const lines = await Line.find({ stops: stop._id, active: true });
        const lineIds = lines.map((l) => l._id);

        const vehicles = await Vehicle.find({
          line: { $in: lineIds },
          status: { $ne: "out_of_service" },
        }).populate("line");

        const nextPassages = lines
          .map((line) => {
            const lineVehicles = vehicles.filter((v) => v.line && String(v.line._id) === String(line._id));
            if (lineVehicles.length === 0) return null;

            const best = lineVehicles
              .map((v) => ({
                vehicle: v,
                ...estimateEtaMinutes(v.location.coordinates, stop.location.coordinates, v.speedKmh),
              }))
              .sort((a, b) => a.etaMinutes - b.etaMinutes)[0];

            return {
              line: { _id: line._id, number: line.number, type: line.type, name: line.name, color: line.color },
              etaMinutes: best.etaMinutes,
              vehicleCode: best.vehicle.code,
            };
          })
          .filter(Boolean)
          .sort((a, b) => a.etaMinutes - b.etaMinutes);

        return {
          _id: stop._id,
          name: stop.name,
          location: stop.location,
          city: stop.city,
          distanceKm,
          nextPassages,
        };
      })
    );

    res.json(results);
  } catch (err) {
    next(err);
  }
}

function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Text search over stop names in every language, used by the Explore,
// Departures and journey-planner screens. Each result lists the active lines
// serving the stop so the UI can show line identity without extra requests.
async function searchStops(req, res, next) {
  try {
    const q = String(req.query.q || "").trim();
    if (q.length < 2) return res.json([]);
    const rx = new RegExp(escapeRegex(q), "i");
    const stops = await Stop.find({
      $or: [{ "name.fr": rx }, { "name.ar": rx }, { "name.en": rx }, { "name.tn": rx }],
    }).limit(20);
    const lines = await Line.find({ active: true, stops: { $in: stops.map((s) => s._id) } }).select(
      "number type name color stops"
    );
    res.json(
      stops.map((stop) => ({
        _id: stop._id,
        name: stop.name,
        location: stop.location,
        city: stop.city,
        lines: lines
          .filter((l) => l.stops.some((id) => String(id) === String(stop._id)))
          .map((l) => ({ _id: l._id, number: l.number, type: l.type, name: l.name, color: l.color })),
      }))
    );
  } catch (err) {
    next(err);
  }
}

module.exports = { listNearbyStops, searchStops };
