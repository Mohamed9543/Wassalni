const express = require("express");
const { listNearbyVehicles, getVehicle, updateVehiclePosition } = require("../controllers/vehicleController");
const { requireDeviceKey } = require("../middleware/deviceAuth");
const { validateBody } = require("../middleware/validate");
const { vehiclePositionLimiter } = require("../middleware/rateLimit");
const { updateVehiclePositionSchema } = require("../validation/schemas");

const router = express.Router();

router.get("/nearby", listNearbyVehicles);
router.get("/:id", getVehicle);
router.patch(
  "/:id/position",
  vehiclePositionLimiter,
  requireDeviceKey,
  validateBody(updateVehiclePositionSchema),
  updateVehiclePosition
);

module.exports = router;
