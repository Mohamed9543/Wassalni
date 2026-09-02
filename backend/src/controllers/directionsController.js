const { findDirections } = require("../utils/routing");

async function getDirections(req, res, next) {
  try {
    const { fromLng, fromLat, toLng, toLat } = req.query;
    if (!fromLng || !fromLat || !toLng || !toLat) {
      return res.status(400).json({ message: "fromLng, fromLat, toLng and toLat are required" });
    }

    const result = await findDirections(
      [Number(fromLng), Number(fromLat)],
      [Number(toLng), Number(toLat)]
    );

    res.json(result);
  } catch (err) {
    next(err);
  }
}

module.exports = { getDirections };
