const express = require("express");
const { getDirections } = require("../controllers/directionsController");

const router = express.Router();

router.get("/", getDirections);

module.exports = router;
