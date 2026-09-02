const express = require("express");
const { listPricing } = require("../controllers/pricingController");

const router = express.Router();

router.get("/", listPricing);

module.exports = router;
