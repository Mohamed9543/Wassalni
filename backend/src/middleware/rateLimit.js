const rateLimit = require("express-rate-limit");

// Anti-spam on community reports: generous enough for real usage, tight
// enough to block scripted flooding of the reports feed.
const reportLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many reports sent recently. Please try again later." },
});

// Vehicle position updates come from a small, known set of devices, so the
// limit is high (frequent GPS pings) but still bounds a misbehaving device.
const vehiclePositionLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many position updates. Slow down the update frequency." },
});

// Blunts credential-stuffing / brute-force attempts against login+register.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts. Please try again later." },
});

// LLM calls cost money per request - keep this tight regardless of the
// generous limits elsewhere.
const assistantLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many questions sent recently. Please try again in a few minutes." },
});

module.exports = { reportLimiter, vehiclePositionLimiter, authLimiter, assistantLimiter };
