const express = require("express");
const { askAssistant } = require("../controllers/assistantController");
const { validateBody } = require("../middleware/validate");
const { assistantLimiter } = require("../middleware/rateLimit");
const { askAssistantSchema } = require("../validation/schemas");

const router = express.Router();

router.post("/ask", assistantLimiter, validateBody(askAssistantSchema), askAssistant);

module.exports = router;
