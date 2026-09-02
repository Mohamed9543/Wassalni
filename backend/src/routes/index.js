const express = require("express");
const lineRoutes = require("./lineRoutes");
const vehicleRoutes = require("./vehicleRoutes");
const reportRoutes = require("./reportRoutes");
const authRoutes = require("./authRoutes");
const stopRoutes = require("./stopRoutes");
const directionsRoutes = require("./directionsRoutes");
const pricingRoutes = require("./pricingRoutes");
const assistantRoutes = require("./assistantRoutes");
const adminRoutes = require("./adminRoutes");

const router = express.Router();

router.get("/health", (_req, res) => res.json({ status: "ok" }));
router.use("/auth", authRoutes);
router.use("/lines", lineRoutes);
router.use("/vehicles", vehicleRoutes);
router.use("/reports", reportRoutes);
router.use("/stops", stopRoutes);
router.use("/directions", directionsRoutes);
router.use("/pricing", pricingRoutes);
router.use("/assistant", assistantRoutes);
router.use("/admin", adminRoutes);

module.exports = router;
