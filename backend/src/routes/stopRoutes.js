const express = require("express");
const { listNearbyStops, searchStops } = require("../controllers/stopController");

const router = express.Router();

router.get("/nearby", listNearbyStops);
router.get("/search", searchStops);

module.exports = router;
