const express = require("express");
const { listNearbyStops } = require("../controllers/stopController");

const router = express.Router();

router.get("/nearby", listNearbyStops);

module.exports = router;
