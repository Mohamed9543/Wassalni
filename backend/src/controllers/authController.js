const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const User = require("../models/User");

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "30d" });
}

let googleClient = null;
function getGoogleClient() {
  if (!googleClient) googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
  return googleClient;
}

async function googleAuth(req, res, next) {
  try {
    if (!process.env.GOOGLE_CLIENT_ID) {
      return res.status(503).json({ message: "Google sign-in is not configured on this server." });
    }

    const { idToken } = req.body;
    let payload;
    try {
      const ticket = await getGoogleClient().verifyIdToken({
        idToken,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
      payload = ticket.getPayload();
    } catch {
      return res.status(401).json({ message: "Invalid Google token" });
    }

    if (!payload?.email) {
      return res.status(401).json({ message: "Google account has no email" });
    }

    let user = await User.findOne({ googleId: payload.sub });
    if (!user) {
      // Link to an existing password account with the same email, or create one.
      user = await User.findOne({ email: payload.email.toLowerCase() });
      if (user) {
        user.googleId = payload.sub;
        await user.save();
      } else {
        user = await User.create({
          name: payload.name || payload.email.split("@")[0],
          email: payload.email,
          googleId: payload.sub,
        });
      }
    }

    const token = signToken(user);
    res.json({ token, user: user.toPublicJSON() });
  } catch (err) {
    next(err);
  }
}

async function register(req, res, next) {
  try {
    const { name, email, password, preferredLanguage } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: "name, email and password are required" });
    }

    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ message: "Email already registered" });

    const user = await User.create({ name, email, password, preferredLanguage });
    const token = signToken(user);

    res.status(201).json({ token, user: user.toPublicJSON() });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = signToken(user);
    res.json({ token, user: user.toPublicJSON() });
  } catch (err) {
    next(err);
  }
}

async function getMe(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user.toPublicJSON());
  } catch (err) {
    next(err);
  }
}

async function updateMe(req, res, next) {
  try {
    const { name, preferredLanguage } = req.body;
    const update = {};
    if (name !== undefined) update.name = name;
    if (preferredLanguage !== undefined) update.preferredLanguage = preferredLanguage;

    const user = await User.findByIdAndUpdate(req.user.id, update, { new: true, runValidators: true });
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user.toPublicJSON());
  } catch (err) {
    next(err);
  }
}

async function getFavorites(req, res, next) {
  try {
    const user = await User.findById(req.user.id).populate("favoriteLines").populate("favoriteStops");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({
      favoriteLines: user.favoriteLines,
      favoriteStops: user.favoriteStops,
      favoriteTrips: user.favoriteTrips,
    });
  } catch (err) {
    next(err);
  }
}

async function updateFavorites(req, res, next) {
  try {
    const { favoriteLines, favoriteStops, favoriteTrips } = req.body;
    const update = {};
    if (favoriteLines !== undefined) update.favoriteLines = favoriteLines;
    if (favoriteStops !== undefined) update.favoriteStops = favoriteStops;
    if (favoriteTrips !== undefined) update.favoriteTrips = favoriteTrips;

    const user = await User.findByIdAndUpdate(req.user.id, update, { new: true, runValidators: true })
      .populate("favoriteLines")
      .populate("favoriteStops");
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({
      favoriteLines: user.favoriteLines,
      favoriteStops: user.favoriteStops,
      favoriteTrips: user.favoriteTrips,
    });
  } catch (err) {
    next(err);
  }
}

// Unions locally-stored (AsyncStorage) favorites into the account on first
// login/register from a device, without clobbering favorites already saved
// to the account from another device.
async function mergeFavorites(req, res, next) {
  try {
    const { favoriteLines = [], favoriteStops = [], favoriteTrips = [] } = req.body;
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const existingLineIds = new Set(user.favoriteLines.map(String));
    favoriteLines.forEach((id) => existingLineIds.add(String(id)));
    user.favoriteLines = Array.from(existingLineIds);

    const existingStopIds = new Set(user.favoriteStops.map(String));
    favoriteStops.forEach((id) => existingStopIds.add(String(id)));
    user.favoriteStops = Array.from(existingStopIds);

    const existingTripKeys = new Set(user.favoriteTrips.map((t) => `${t.fromStopId}-${t.toStopId}`));
    favoriteTrips.forEach((trip) => {
      const key = `${trip.fromStopId}-${trip.toStopId}`;
      if (!existingTripKeys.has(key)) {
        user.favoriteTrips.push(trip);
        existingTripKeys.add(key);
      }
    });

    await user.save();
    await user.populate("favoriteLines");
    await user.populate("favoriteStops");

    res.json({
      favoriteLines: user.favoriteLines,
      favoriteStops: user.favoriteStops,
      favoriteTrips: user.favoriteTrips,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  login,
  googleAuth,
  getMe,
  updateMe,
  getFavorites,
  updateFavorites,
  mergeFavorites,
};
