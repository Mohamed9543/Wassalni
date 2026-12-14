const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    action: { type: String, required: true }, // e.g. "line.create", "vehicle.delete"
    entityType: {
      type: String,
      enum: ["line", "stop", "vehicle", "user", "report"],
      required: true,
    },
    entityId: { type: mongoose.Schema.Types.ObjectId },
    summary: { type: String, required: true }, // human-readable one-liner for the audit feed
  },
  { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model("AuditLog", auditLogSchema);
