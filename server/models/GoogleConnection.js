
const mongoose = require("mongoose");

const googleConnectionSchema = new mongoose.Schema(
  {
    accountKey: {
      type: String,
      required: true,
      unique: true,
      default: "primary",
    },
    email: {
      type: String,
      required: true,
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

module.exports = mongoose.model(
  "GoogleConnection",
  googleConnectionSchema
);
