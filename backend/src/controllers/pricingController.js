const Pricing = require("../models/Pricing");

async function listPricing(req, res, next) {
  try {
    const pricing = await Pricing.find().sort({ network: 1 });
    res.json(pricing);
  } catch (err) {
    next(err);
  }
}

module.exports = { listPricing };
