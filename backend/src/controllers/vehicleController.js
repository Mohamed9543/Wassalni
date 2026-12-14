const Vehicle = require("../models/Vehicle");

const MAX_RADIUS_METERS = 3000;

async function listNearbyVehicles(req, res, next) {
  try {
    const { lng, lat, radius, type } = req.query;
    if (!lng || !lat) {
      return res.status(400).json({ message: "lng and lat query params are required" });
    }

    const query = {
      location: {
        $near: {
          $geometry: { type: "Point", coordinates: [Number(lng), Number(lat)] },
          $maxDistance: Number(radius) || MAX_RADIUS_METERS,
        },
      },
      status: { $ne: "out_of_service" },
    };

    let vehicles = await Vehicle.find(query).populate("line").limit(100);

    if (type) {
      vehicles = vehicles.filter((v) => v.line && v.line.type === type);
    }

    res.json(vehicles);
  } catch (err) {
    next(err);
  }
}

async function getVehicle(req, res, next) {
  try {
    const vehicle = await Vehicle.findById(req.params.id).populate("line");
    if (!vehicle) return res.status(404).json({ message: "Vehicle not found" });
    res.json(vehicle);
  } catch (err) {
    next(err);
  }
}

async function updateVehiclePosition(req, res, next) {
  try {
    const { id } = req.params;
    const { lng, lat, heading, speedKmh, status, occupancy } = req.body;

    const update = { lastUpdated: new Date() };
    if (lng !== undefined && lat !== undefined) {
      update.location = { type: "Point", coordinates: [lng, lat] };
    }
    if (heading !== undefined) update.heading = heading;
    if (speedKmh !== undefined) update.speedKmh = speedKmh;
    if (status !== undefined) update.status = status;
    if (occupancy !== undefined) update.occupancy = occupancy;

    const vehicle = await Vehicle.findByIdAndUpdate(id, update, { new: true }).populate("line");
    if (!vehicle) return res.status(404).json({ message: "Vehicle not found" });

    req.app.get("io").to(`line:${vehicle.line._id}`).emit("vehicle:update", vehicle);

    res.json(vehicle);
  } catch (err) {
    next(err);
  }
}

module.exports = { listNearbyVehicles, getVehicle, updateVehiclePosition };
