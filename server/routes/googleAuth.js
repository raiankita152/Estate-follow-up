const express = require("express");
const crypto = require("node:crypto");
const { google } = require("googleapis");

const GoogleConnection = require("../models/GoogleConnection");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");
const { encryptToken, decryptToken } = require("../utils/googleTokens");

const router = express.Router();
const STATE_COOKIE = "estatefollow_google_oauth_state";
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
  if (typeof received !== "string" || typeof expected !== "string") {
    return false;
  }

  const receivedBuffer = Buffer.from(received);
  const expectedBuffer = Buffer.from(expected);

  return (
    receivedBuffer.length === expectedBuffer.length &&
    crypto.timingSafeEqual(receivedBuffer, expectedBuffer)
  );
}

function stateCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 10 * 60 * 1000,
    path: "/",
  };
}

function clearStateCookie(res) {
  res.clearCookie(STATE_COOKIE, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
}

function getEmployeeAccountKey(userId) {
  return `user:${userId}`;
}

// All Google Calendar routes require an authenticated EstateFollow employee.
router.get("/google", authMiddleware, (req, res) => {
  try {
    const oauth2Client = createOAuthClient();
    const state = crypto.randomBytes(32).toString("hex");

    // Bind the short-lived OAuth state cookie to the employee who started it.
    res.cookie(
      STATE_COOKIE,
      `${state}.${req.user.id}`,
      stateCookieOptions()
    );

    const authorizationUrl = oauth2Client.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: SCOPES,
      state,
    });

    return res.redirect(authorizationUrl);
  } catch (error) {
    console.error("Google authorization error:", error.message);
    return res.status(500).send("Unable to start Google authorization");
  }
});

// Google sends the browser back here after consent. The employee login cookie
// (SameSite=Lax) and the state cookie identify and validate the same employee.
router.get("/google/callback", async (req, res) => {
  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";

  try {
    const { code, state, error } = req.query;
    const savedStateCookie = req.cookies?.[STATE_COOKIE] || "";
    const separatorIndex = savedStateCookie.lastIndexOf(".");
    const savedState = separatorIndex >= 0
      ? savedStateCookie.slice(0, separatorIndex)
      : "";
    const savedUserId = separatorIndex >= 0
      ? savedStateCookie.slice(separatorIndex + 1)
      : "";

    clearStateCookie(res);

    if (error) {
      return res.redirect(`${frontendUrl}/?googleCalendar=error`);
    }

    if (!safeStateMatch(state, savedState) || !savedUserId) {
      return res.status(403).send("Invalid Google OAuth state");
    }

    // The state cookie was created only after an authenticated employee started
    // OAuth. Resolve that employee here instead of relying on the login cookie
    // surviving Google's cross-site redirect.
    const employee = await User.findById(savedUserId).select("_id email");
    if (!employee) {
      return res.status(401).send("EstateFollow employee session was not found. Please log in and connect again.");
    }

    if (typeof code !== "string") {
      return res.status(400).send("Authorization code missing");
    }

    const oauth2Client = createOAuthClient();
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    const oauth2 = google.oauth2({ auth: oauth2Client, version: "v2" });
    const { data: userInfo } = await oauth2.userinfo.get();

    if (!userInfo.email) {
      throw new Error("Unable to identify the Google account");
    }

    const employeeId = employee._id.toString();
    const existingConnection = await GoogleConnection.findOne({
      userId: employeeId,
    });

    // Google may omit refresh_token on a reconnection. Preserve only this
    // employee's previously stored token, never another employee's token.
    let refreshToken = tokens.refresh_token;

    if (!refreshToken && existingConnection) {
      refreshToken = decryptToken(existingConnection.encryptedRefreshToken);
    }

    if (!refreshToken) {
      throw new Error(
        "Google did not provide a refresh token. Please reconnect and grant consent."
      );
    }

    await GoogleConnection.findOneAndUpdate(
      { userId: employeeId },
      {
        $set: {
          accountKey: getEmployeeAccountKey(employeeId),
          userId: employeeId,
          email: userInfo.email.toLowerCase(),
          encryptedRefreshToken: encryptToken(refreshToken),
        },
        $setOnInsert: { connectedAt: new Date() },
      },
      { upsert: true, new: true, runValidators: true }
    );

    return res.redirect(`${frontendUrl}/?googleCalendar=connected`);
  } catch (error) {
    console.error("Google callback error:", error.message);
    return res.redirect(`${frontendUrl}/?googleCalendar=error`);
  }
});

// Return only the current employee's Google connection.
router.get("/google/status", authMiddleware, async (req, res) => {
  try {
    const connection = await GoogleConnection.findOne({
      userId: req.user.id,
    }).select("email connectedAt");

    return res.json({
      success: true,
      connected: Boolean(connection),
      account: connection
        ? { email: connection.email, connectedAt: connection.connectedAt }
        : null,
    });
  } catch (error) {
    console.error("Google status error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to check Google connection",
    });
  }
});

// Disconnect only the current employee's Google account.
router.post("/google/disconnect", authMiddleware, async (req, res) => {
  try {
    await GoogleConnection.deleteOne({ userId: req.user.id });

    return res.json({
      success: true,
      message: "Google Calendar disconnected",
    });
  } catch (error) {
    console.error("Google disconnect error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to disconnect Google Calendar",
    });
  }
});

module.exports = router;
