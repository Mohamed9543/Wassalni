const mongoose = require("mongoose");

const lineSchema = new mongoose.Schema(
  {
    number: { type: String, required: true }, // e.g. "27"
    type: { type: String, enum: ["bus", "metro", "train"], required: true },
    name: {
      fr: { type: String, required: true }, // e.g. "Raoued - 10 Decembre"
      ar: { type: String, required: true },
      tn: { type: String },
      en: { type: String },
    },
    color: { type: String, default: "#FFD400" }, // Tunisian bus yellow
    stops: [{ type: mongoose.Schema.Types.ObjectId, ref: "Stop" }],
    path: {
      type: { type: String, enum: ["LineString"], default: "LineString" },
      coordinates: { type: [[Number]], default: [] }, // [[lng, lat], ...]
    },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Line", lineSchema);
