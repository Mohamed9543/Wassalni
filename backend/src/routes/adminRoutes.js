const express = require("express");
const {
  getStats,
  listUsers,
  updateUserRole,
  deleteUser,
  listLinesAdmin,
  createLine,
  updateLine,
  deleteLine,
  listStopsAdmin,
  createStop,
  updateStop,
  deleteStop,
  listVehiclesAdmin,
  createVehicle,
  updateVehicleAdmin,
  deleteVehicle,
  updateReportStatus,
  listAuditLogs,
} = require("../controllers/adminController");
const { requireAuth, requireAdmin } = require("../middleware/auth");
const { validateBody } = require("../middleware/validate");
const {
  createLineSchema,
  updateLineSchema,
  createStopSchema,
  updateStopSchema,
  createVehicleSchema,
  updateVehicleSchema,
  updateReportStatusSchema,
  updateUserRoleSchema,
} = require("../validation/schemas");

const router = express.Router();

// Every route below requires a valid admin session.
router.use(requireAuth, requireAdmin);

router.get("/stats", getStats);

router.get("/users", listUsers);
router.patch("/users/:id/role", validateBody(updateUserRoleSchema), updateUserRole);
router.delete("/users/:id", deleteUser);

router.get("/lines", listLinesAdmin);
router.post("/lines", validateBody(createLineSchema), createLine);
router.put("/lines/:id", validateBody(updateLineSchema), updateLine);
router.delete("/lines/:id", deleteLine);

router.get("/stops", listStopsAdmin);
router.post("/stops", validateBody(createStopSchema), createStop);
router.put("/stops/:id", validateBody(updateStopSchema), updateStop);
router.delete("/stops/:id", deleteStop);

router.get("/vehicles", listVehiclesAdmin);
router.post("/vehicles", validateBody(createVehicleSchema), createVehicle);
router.put("/vehicles/:id", validateBody(updateVehicleSchema), updateVehicleAdmin);
router.delete("/vehicles/:id", deleteVehicle);

router.patch("/reports/:id/status", validateBody(updateReportStatusSchema), updateReportStatus);

router.get("/audit-logs", listAuditLogs);

module.exports = router;
