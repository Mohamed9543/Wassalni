const crypto = require("crypto");

// Guards the vehicle-position ingestion endpoint. Real operator GPS hardware
// or a fleet-management system would authenticate with a per-device key here
// instead of a user JWT. This is intentionally separate from user auth: it is
// the anchor point for connecting real GPS/IoT sources later without ever
// simulating vehicle positions ourselves.
function requireDeviceKey(req, res, next) {
  const expected = process.env.VEHICLE_INGEST_KEY;
  if (!expected) {
    return res.status(500).json({ message: "Vehicle ingestion is not configured on this server" });
  }

  const provided = req.headers["x-device-key"];
  if (!provided || typeof provided !== "string") {
    return res.status(401).json({ message: "Missing x-device-key header" });
  }

  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  const valid = a.length === b.length && crypto.timingSafeEqual(a, b);
  if (!valid) {
    return res.status(401).json({ message: "Invalid device key" });
  }

  next();
}

module.exports = { requireDeviceKey };
