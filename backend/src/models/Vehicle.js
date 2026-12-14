const mongoose = require("mongoose");

const vehicleSchema = new mongoose.Schema(
  {
    code: { type: String, required: true }, // internal vehicle code / plate
    line: { type: mongoose.Schema.Types.ObjectId, ref: "Line", required: true },
    location: {
      type: { type: String, enum: ["Point"], default: "Point" },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    heading: { type: Number, default: 0 }, // degrees
    speedKmh: { type: Number, default: 0 },
    status: { type: String, enum: ["in_service", "delayed", "out_of_service"], default: "in_service" },
    occupancy: {
      type: String,
      enum: ["empty", "low", "medium", "high", "full"],
      default: "low",
    },
    lastUpdated: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

vehicleSchema.index({ location: "2dsphere" });

module.exports = mongoose.model("Vehicle", vehicleSchema);
