const mongoose = require("mongoose");

const googleConnectionSchema = new mongoose.Schema(
  {
    // Keep accountKey unique for compatibility with the existing MongoDB index.
    // Each employee gets a distinct key; the old "primary" record is left untouched.
    accountKey: {
      type: String,
      required: true,
      unique: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    encryptedRefreshToken: {
      type: String,
      required: true,
    },
    connectedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("GoogleConnection", googleConnectionSchema);
