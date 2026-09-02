const express = require("express");
const {
  register,
  login,
  googleAuth,
  getMe,
  updateMe,
  getFavorites,
  updateFavorites,
  mergeFavorites,
} = require("../controllers/authController");
const { requireAuth } = require("../middleware/auth");
const { validateBody } = require("../middleware/validate");
const { authLimiter } = require("../middleware/rateLimit");
const {
  registerSchema,
  loginSchema,
  googleAuthSchema,
  updateMeSchema,
  updateFavoritesSchema,
} = require("../validation/schemas");

const router = express.Router();

router.post("/register", authLimiter, validateBody(registerSchema), register);
router.post("/login", authLimiter, validateBody(loginSchema), login);
router.post("/google", authLimiter, validateBody(googleAuthSchema), googleAuth);

router.get("/me", requireAuth, getMe);
router.patch("/me", requireAuth, validateBody(updateMeSchema), updateMe);

router.get("/me/favorites", requireAuth, getFavorites);
router.put("/me/favorites", requireAuth, validateBody(updateFavoritesSchema), updateFavorites);
router.post("/me/favorites/merge", requireAuth, validateBody(updateFavoritesSchema), mergeFavorites);

module.exports = router;
