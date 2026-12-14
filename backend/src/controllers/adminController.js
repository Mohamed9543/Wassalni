const User = require("../models/User");
const Line = require("../models/Line");
const Stop = require("../models/Stop");
const Vehicle = require("../models/Vehicle");
const Report = require("../models/Report");
const AuditLog = require("../models/AuditLog");

// Fire-and-forget: an audit trail entry should never block or fail the
// admin action it's recording, so failures are swallowed.
function logAudit(req, { action, entityType, entityId, summary }) {
  AuditLog.create({ admin: req.user.id, action, entityType, entityId, summary }).catch(() => {});
}

// ---------- Stats ----------

async function getStats(req, res, next) {
  try {
    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const since7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      totalLines,
      totalStops,
      totalVehicles,
      activeVehicles,
      totalReports,
      reportsLast24h,
      reportsLast7d,
      reportsByStatus,
      reportsByType,
      reportsByLineRaw,
    ] = await Promise.all([
      User.countDocuments(),
      Line.countDocuments({ active: true }),
      Stop.countDocuments(),
      Vehicle.countDocuments(),
      Vehicle.countDocuments({ status: { $ne: "out_of_service" } }),
      Report.countDocuments(),
      Report.countDocuments({ createdAt: { $gte: since24h } }),
      Report.countDocuments({ createdAt: { $gte: since7d } }),
      Report.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Report.aggregate([{ $group: { _id: "$type", count: { $sum: 1 } } }]),
      Report.aggregate([
        { $match: { line: { $ne: null } } },
        { $group: { _id: "$line", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
    ]);

    const lineIds = reportsByLineRaw.map((r) => r._id);
    const lines = await Line.find({ _id: { $in: lineIds } }).select("number name type");
    const lineById = new Map(lines.map((l) => [String(l._id), l]));
    const reportsByLine = reportsByLineRaw.map((r) => ({
      line: lineById.get(String(r._id)) ?? null,
      count: r.count,
    }));

    res.json({
      totals: { users: totalUsers, lines: totalLines, stops: totalStops, vehicles: totalVehicles, activeVehicles },
      reports: {
        total: totalReports,
        last24h: reportsLast24h,
        last7d: reportsLast7d,
        byStatus: Object.fromEntries(reportsByStatus.map((r) => [r._id, r.count])),
        byType: Object.fromEntries(reportsByType.map((r) => [r._id, r.count])),
        byLine: reportsByLine,
      },
    });
  } catch (err) {
    next(err);
  }
}

// ---------- Users ----------

async function listUsers(req, res, next) {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 }).limit(200);
    res.json(users);
  } catch (err) {
    next(err);
  }
}

async function updateUserRole(req, res, next) {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { role: req.body.role }, { new: true }).select(
      "-password"
    );
    if (!user) return res.status(404).json({ message: "User not found" });
    logAudit(req, {
      action: "user.role_change",
      entityType: "user",
      entityId: user._id,
      summary: `Set ${user.email} role to ${user.role}`,
    });
    res.json(user);
  } catch (err) {
    next(err);
  }
}

async function deleteUser(req, res, next) {
  try {
    if (String(req.params.id) === String(req.user.id)) {
      return res.status(400).json({ message: "You cannot delete your own account" });
    }
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    logAudit(req, {
      action: "user.delete",
      entityType: "user",
      entityId: user._id,
      summary: `Deleted user ${user.email}`,
    });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

// ---------- Lines ----------

// Unlike the public /lines endpoint this includes inactive lines, so an
// admin can find and reactivate a line they switched off.
async function listLinesAdmin(req, res, next) {
  try {
    const lines = await Line.find().select("-path").sort({ type: 1, number: 1 });
    res.json(lines);
  } catch (err) {
    next(err);
  }
}

async function createLine(req, res, next) {
  try {
    const existing = await Line.findOne({ number: req.body.number, type: req.body.type });
    if (existing) {
      return res.status(409).json({ message: `A ${req.body.type} line numbered ${req.body.number} already exists` });
    }
    const line = await Line.create(req.body);
    logAudit(req, {
      action: "line.create",
      entityType: "line",
      entityId: line._id,
      summary: `Created line ${line.number} · ${line.name.fr}`,
    });
    res.status(201).json(line);
  } catch (err) {
    next(err);
  }
}

async function updateLine(req, res, next) {
  try {
    const line = await Line.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!line) return res.status(404).json({ message: "Line not found" });
    logAudit(req, {
      action: "line.update",
      entityType: "line",
      entityId: line._id,
      summary: `Updated line ${line.number} · ${line.name.fr}`,
    });
    res.json(line);
  } catch (err) {
    next(err);
  }
}

async function deleteLine(req, res, next) {
  try {
    const line = await Line.findByIdAndDelete(req.params.id);
    if (!line) return res.status(404).json({ message: "Line not found" });
    await Vehicle.deleteMany({ line: line._id });
    logAudit(req, {
      action: "line.delete",
      entityType: "line",
      entityId: line._id,
      summary: `Deleted line ${line.number} · ${line.name.fr}`,
    });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

// ---------- Stops ----------

async function listStopsAdmin(req, res, next) {
  try {
    const stops = await Stop.find().sort({ "name.fr": 1 }).limit(1000);
    const lines = await Line.find().select("number type stops");
    const result = stops.map((stop) => ({
      ...stop.toObject(),
      lines: lines
        .filter((l) => l.stops.some((id) => String(id) === String(stop._id)))
        .map((l) => ({ _id: l._id, number: l.number, type: l.type })),
    }));
    res.json(result);
  } catch (err) {
    next(err);
  }
}

async function createStop(req, res, next) {
  try {
    const { name, lng, lat, city } = req.body;
    const stop = await Stop.create({ name, city, location: { type: "Point", coordinates: [lng, lat] } });
    logAudit(req, {
      action: "stop.create",
      entityType: "stop",
      entityId: stop._id,
      summary: `Created stop ${stop.name.fr}`,
    });
    res.status(201).json(stop);
  } catch (err) {
    next(err);
  }
}

async function updateStop(req, res, next) {
  try {
    const { name, lng, lat, city } = req.body;
    const update = {};
    if (name !== undefined) update.name = name;
    if (city !== undefined) update.city = city;
    if (lng !== undefined && lat !== undefined) update.location = { type: "Point", coordinates: [lng, lat] };

    const stop = await Stop.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    if (!stop) return res.status(404).json({ message: "Stop not found" });
    logAudit(req, {
      action: "stop.update",
      entityType: "stop",
      entityId: stop._id,
      summary: `Updated stop ${stop.name.fr}`,
    });
    res.json(stop);
  } catch (err) {
    next(err);
  }
}

async function deleteStop(req, res, next) {
  try {
    const stop = await Stop.findByIdAndDelete(req.params.id);
    if (!stop) return res.status(404).json({ message: "Stop not found" });
    await Line.updateMany({ stops: stop._id }, { $pull: { stops: stop._id } });
    logAudit(req, {
      action: "stop.delete",
      entityType: "stop",
      entityId: stop._id,
      summary: `Deleted stop ${stop.name.fr}`,
    });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

// ---------- Vehicles ----------

async function listVehiclesAdmin(req, res, next) {
  try {
    const vehicles = await Vehicle.find().populate("line").sort({ createdAt: -1 }).limit(200);
    res.json(vehicles);
  } catch (err) {
    next(err);
  }
}

async function createVehicle(req, res, next) {
  try {
    const { code, line, lng, lat, status, occupancy } = req.body;
    const vehicle = await Vehicle.create({
      code,
      line,
      status,
      occupancy,
      location: { type: "Point", coordinates: [lng, lat] },
    });
    await vehicle.populate("line");
    logAudit(req, {
      action: "vehicle.create",
      entityType: "vehicle",
      entityId: vehicle._id,
      summary: `Created vehicle ${vehicle.code}`,
    });
    res.status(201).json(vehicle);
  } catch (err) {
    next(err);
  }
}

async function updateVehicleAdmin(req, res, next) {
  try {
    const vehicle = await Vehicle.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate("line");
    if (!vehicle) return res.status(404).json({ message: "Vehicle not found" });
    const changes = Object.keys(req.body).join(", ");
    logAudit(req, {
      action: "vehicle.update",
      entityType: "vehicle",
      entityId: vehicle._id,
      summary: `Updated vehicle ${vehicle.code} (${changes})`,
    });
    res.json(vehicle);
  } catch (err) {
    next(err);
  }
}

async function deleteVehicle(req, res, next) {
  try {
    const vehicle = await Vehicle.findByIdAndDelete(req.params.id);
    if (!vehicle) return res.status(404).json({ message: "Vehicle not found" });
    logAudit(req, {
      action: "vehicle.delete",
      entityType: "vehicle",
      entityId: vehicle._id,
      summary: `Deleted vehicle ${vehicle.code}`,
    });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

// ---------- Reports / incidents ----------

async function updateReportStatus(req, res, next) {
  try {
    const report = await Report.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true, runValidators: true }
    ).populate("line");
    if (!report) return res.status(404).json({ message: "Report not found" });
    logAudit(req, {
      action: "report.status_change",
      entityType: "report",
      entityId: report._id,
      summary: `Marked ${report.type} report as ${report.status}`,
    });
    res.json(report);
  } catch (err) {
    next(err);
  }
}

// ---------- Audit log ----------

async function listAuditLogs(req, res, next) {
  try {
    const limit = Math.min(Number(req.query.limit) || 50, 200);
    const logs = await AuditLog.find()
      .populate("admin", "name email")
      .sort({ createdAt: -1 })
      .limit(limit);
    res.json(logs);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getStats,
  listUsers,
  updateUserRole,
  deleteUser,
  listLinesAdmin,
  createLine,
  updateLine,
  deleteLine,
  listStopsAdmin,
  createStop,
  updateStop,
  deleteStop,
  listVehiclesAdmin,
  createVehicle,
  updateVehicleAdmin,
  deleteVehicle,
  updateReportStatus,
  listAuditLogs,
};
