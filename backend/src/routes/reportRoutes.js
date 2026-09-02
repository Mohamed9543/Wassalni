const express = require("express");
const { createReport, listReports } = require("../controllers/reportController");
const { optionalAuth } = require("../middleware/auth");
const { validateBody } = require("../middleware/validate");
const { reportLimiter } = require("../middleware/rateLimit");
const { createReportSchema } = require("../validation/schemas");

const router = express.Router();

router.post("/", reportLimiter, optionalAuth, validateBody(createReportSchema), createReport);
router.get("/", listReports);

module.exports = router;
