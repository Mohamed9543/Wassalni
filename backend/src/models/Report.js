const mongoose = require("mongoose");

const reportSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    line: { type: mongoose.Schema.Types.ObjectId, ref: "Line" },
    vehicle: { type: mongoose.Schema.Types.ObjectId, ref: "Vehicle" },
    type: {
      type: String,
      enum: [
        "delay",
        "overcrowding",
        "breakdown",
        "cleanliness",
        "driver_behavior",
        "stop_inaccessible",
        "accident",
        "other",
      ],
      required: true,
    },
    description: { type: String, maxlength: 1000 },
    location: {
      type: { type: String, enum: ["Point"], default: "Point" },
      coordinates: { type: [Number] },
    },
    status: { type: String, enum: ["pending", "reviewed", "resolved"], default: "pending" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Report", reportSchema);
