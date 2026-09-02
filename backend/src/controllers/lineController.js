const Line = require("../models/Line");
const Vehicle = require("../models/Vehicle");
const { estimateEtaMinutes } = require("../utils/eta");
const { computeTrafficStatus } = require("../utils/trafficStatus");

async function listLines(req, res, next) {
  try {
    const { type, q } = req.query;
    const filter = { active: true };
    if (type) filter.type = type;
    if (q) {
      filter.$or = [
        { number: new RegExp(q, "i") },
        { "name.fr": new RegExp(q, "i") },
        { "name.ar": new RegExp(q, "i") },
        { "name.en": new RegExp(q, "i") },
      ];
    }
    const lines = await Line.find(filter).select("-path").sort({ number: 1 });

    const withStatus = await Promise.all(
      lines.map(async (line) => {
        const base = line.toObject();
        base.trafficStatus = await computeTrafficStatus(line._id);
        return base;
      })
    );

    res.json(withStatus);
  } catch (err) {
    next(err);
  }
}

async function getLine(req, res, next) {
  try {
    const line = await Line.findById(req.params.id).populate("stops");
    if (!line) return res.status(404).json({ message: "Line not found" });

    const trafficStatus = await computeTrafficStatus(line._id);
    const result = line.toObject();
    result.trafficStatus = trafficStatus;

    res.json(result);
  } catch (err) {
    next(err);
  }
}

async function getLineVehiclesWithEta(req, res, next) {
  try {
    const { id } = req.params;
    const { lng, lat } = req.query;

    const line = await Line.findById(id);
    if (!line) return res.status(404).json({ message: "Line not found" });

    const vehicles = await Vehicle.find({ line: id, status: { $ne: "out_of_service" } });

    const userCoords = lng && lat ? [Number(lng), Number(lat)] : null;

    const result = vehicles.map((v) => {
      const base = v.toObject();
      if (userCoords) {
        const { distanceKm, etaMinutes } = estimateEtaMinutes(
          userCoords,
          v.location.coordinates,
          v.speedKmh
        );
        base.distanceKm = distanceKm;
        base.etaMinutes = etaMinutes;
      }
      return base;
    });

    if (userCoords) {
      result.sort((a, b) => (a.etaMinutes ?? Infinity) - (b.etaMinutes ?? Infinity));
    }

    const trafficStatus = await computeTrafficStatus(id);
    const lineWithStatus = { ...line.toObject(), trafficStatus };

    res.json({ line: lineWithStatus, vehicles: result });
  } catch (err) {
    next(err);
  }
}

module.exports = { listLines, getLine, getLineVehiclesWithEta };
