
const express = require("express");
const crypto = require("node:crypto");
const { google } = require("googleapis");

const GoogleConnection = require("../models/GoogleConnection");
const { encryptToken, decryptToken } = require("../utils/googleTokens");

const router = express.Router();

const SCOPES = [
  "openid",
  "email",
  "profile",
  "https://www.googleapis.com/auth/calendar.events",
];

function createOAuthClient() {
  if (
    !process.env.GOOGLE_CLIENT_ID ||
    !process.env.GOOGLE_CLIENT_SECRET ||
    !process.env.GOOGLE_REDIRECT_URI
  ) {
    throw new Error("Google OAuth environment variables are missing");
  }

  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
}

function safeStateMatch(received, expected) {
  if (
    typeof received !== "string" ||
    typeof expected !== "string"
  ) {
    return false;
  }

  const receivedBuffer = Buffer.from(received);
  const expectedBuffer = Buffer.from(expected);

  return (
    receivedBuffer.length === expectedBuffer.length &&
    crypto.timingSafeEqual(receivedBuffer, expectedBuffer)
  );
}

// Start Google authorization
router.get("/google", (req, res) => {
  try {
    const oauth2Client = createOAuthClient();
    const state = crypto.randomBytes(32).toString("hex");

    res.cookie("google_oauth_state", state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 10 * 60 * 1000,
      path: "/",
    });

    const authorizationUrl = oauth2Client.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: SCOPES,
      state,
    });

    res.redirect(authorizationUrl);
  } catch (error) {
    console.error("Google authorization error:", error.message);
    res.status(500).send("Unable to start Google authorization");
  }
});

// Google authorization callback
router.get("/google/callback", async (req, res) => {
  const frontendUrl =
    process.env.FRONTEND_URL || "http://localhost:5173";

  try {
    const { code, state, error } = req.query;
    const savedState = req.cookies?.google_oauth_state;

    res.clearCookie("google_oauth_state", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    if (error) {
      return res.redirect(
        `${frontendUrl}/?googleCalendar=error`
      );
    }

    if (!safeStateMatch(state, savedState)) {
      return res.status(403).send("Invalid OAuth state");
    }

    if (typeof code !== "string") {
      return res.status(400).send("Authorization code missing");
    }

    const oauth2Client = createOAuthClient();

    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    const oauth2 = google.oauth2({
      auth: oauth2Client,
      version: "v2",
    });

    const { data: userInfo } = await oauth2.userinfo.get();

    if (!userInfo.email) {
      throw new Error("Unable to identify the Google account");
    }

    // Preserve the existing refresh token if Google doesn't
    // return a new one during reconnection.
    let refreshToken = tokens.refresh_token;

    if (!refreshToken) {
      const existingConnection =
        await GoogleConnection.findOne({ accountKey: "primary" });

      if (existingConnection) {
        refreshToken = decryptToken(
          existingConnection.encryptedRefreshToken
        );
      }
    }

    if (!refreshToken) {
      throw new Error(
        "Google did not provide a refresh token. Please reconnect and grant consent."
      );
    }

    await GoogleConnection.findOneAndUpdate(
      { accountKey: "primary" },
      {
        $set: {
          email: userInfo.email,
          encryptedRefreshToken: encryptToken(refreshToken),
        },
        $setOnInsert: {
          connectedAt: new Date(),
        },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
      }
    );

    res.redirect(
      `${frontendUrl}/?googleCalendar=connected`
    );
  } catch (error) {
    console.error("Google callback error:", error.message);

    res.redirect(
      `${frontendUrl}/?googleCalendar=error`
    );
  }
});

// Check connection status
router.get("/google/status", async (req, res) => {
  try {
    const connection = await GoogleConnection.findOne({
      accountKey: "primary",
    }).select("email connectedAt");

    res.json({
      success: true,
      connected: Boolean(connection),
      account: connection
        ? {
            email: connection.email,
            connectedAt: connection.connectedAt,
          }
        : null,
    });
  } catch (error) {
    console.error("Google status error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to check Google connection",
    });
  }
});

// Disconnect Google account
router.post("/google/disconnect", async (req, res) => {
  try {
    await GoogleConnection.deleteOne({
      accountKey: "primary",
    });

    res.json({
      success: true,
      message: "Google Calendar disconnected",
    });
  } catch (error) {
    console.error("Google disconnect error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to disconnect Google Calendar",
    });
  }
});

module.exports = router;
