const mongoose = require("mongoose");

const stopSchema = new mongoose.Schema(
  {
    name: {
      fr: { type: String, required: true },
      ar: { type: String, required: true },
      tn: { type: String },
      en: { type: String },
    },
    location: {
      type: { type: String, enum: ["Point"], default: "Point" },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    city: { type: String, default: "Tunis" },
  },
  { timestamps: true }
);

stopSchema.index({ location: "2dsphere" });

module.exports = mongoose.model("Stop", stopSchema);
