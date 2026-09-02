const mongoose = require("mongoose");

// Ticket/subscription pricing per network. `verified` distinguishes real,
// operator-confirmed figures from placeholders - the app must never present
// unverified numbers as official pricing.
const pricingSchema = new mongoose.Schema(
  {
    network: { type: String, enum: ["bus", "metro", "train"], required: true },
    label: {
      fr: { type: String, required: true },
      ar: { type: String, required: true },
      tn: { type: String },
      en: { type: String },
    },
    priceMillimes: { type: Number, required: true },
    verified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Pricing", pricingSchema);
