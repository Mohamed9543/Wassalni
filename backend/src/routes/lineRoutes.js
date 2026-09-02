const express = require("express");
const { listLines, getLine, getLineVehiclesWithEta } = require("../controllers/lineController");

const router = express.Router();

router.get("/", listLines);
router.get("/:id", getLine);
router.get("/:id/vehicles", getLineVehiclesWithEta);

module.exports = router;
