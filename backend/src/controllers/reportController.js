const Report = require("../models/Report");

async function createReport(req, res, next) {
  try {
    const { line, vehicle, type, description, lng, lat } = req.body;

    const report = await Report.create({
      user: req.user?.id,
      line,
      vehicle,
      type,
      description,
      location: lng !== undefined && lat !== undefined ? { type: "Point", coordinates: [lng, lat] } : undefined,
    });
    await report.populate("line");

    req.app.get("io").emit("report:new", report);

    res.status(201).json(report);
  } catch (err) {
    next(err);
  }
}

async function listReports(req, res, next) {
  try {
    const { line, status, ids } = req.query;
    const filter = {};
    if (line) filter.line = line;
    if (status) filter.status = status;
    if (ids) {
      const idList = String(ids)
        .split(",")
        .map((id) => id.trim())
        .filter((id) => /^[0-9a-fA-F]{24}$/.test(id));
      filter._id = { $in: idList };
    }
    // Populate the line (public fields only) so clients can name and colour it.
    const reports = await Report.find(filter)
      .sort({ createdAt: -1 })
      .limit(200)
      .populate("line", "number type name");
    res.json(reports);
  } catch (err) {
    next(err);
  }
}

module.exports = { createReport, listReports };
