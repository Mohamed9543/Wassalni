const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const favoriteTripSchema = new mongoose.Schema(
  {
    fromStopId: { type: mongoose.Schema.Types.ObjectId, ref: "Stop" },
    fromLabel: String,
    toStopId: { type: mongoose.Schema.Types.ObjectId, ref: "Stop" },
    toLabel: String,
  },
  { _id: true }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    // Password-based accounts require it; Google accounts authenticate via
    // googleId instead and never set one.
    password: {
      type: String,
      minlength: 6,
      required: function passwordRequired() {
        return !this.googleId;
      },
    },
    googleId: { type: String, unique: true, sparse: true },
    preferredLanguage: { type: String, enum: ["ar", "tn", "fr", "en"], default: "fr" },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    favoriteLines: [{ type: mongoose.Schema.Types.ObjectId, ref: "Line" }],
    favoriteStops: [{ type: mongoose.Schema.Types.ObjectId, ref: "Stop" }],
    favoriteTrips: [favoriteTripSchema],
  },
  { timestamps: true }
);

userSchema.pre("save", async function hashPassword(next) {
  if (!this.isModified("password") || !this.password) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  if (!this.password) return Promise.resolve(false);
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    preferredLanguage: this.preferredLanguage,
    role: this.role,
    hasPassword: Boolean(this.password),
    favoriteLines: this.favoriteLines,
    favoriteStops: this.favoriteStops,
    favoriteTrips: this.favoriteTrips,
  };
};

module.exports = mongoose.model("User", userSchema);
