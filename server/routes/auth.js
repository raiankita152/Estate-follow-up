const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const nodemailer = require("nodemailer");

const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

const COOKIE_NAME = "estatefollow_token";
const TOKEN_EXPIRY = "7d";
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

// Email transporter
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_APP_PASSWORD?.replace(/\s/g, ""),
  },
});

function getCookieOptions() {
  const isProduction = process.env.NODE_ENV === "production";

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    maxAge: COOKIE_MAX_AGE,
    path: "/",
  };
}

function createToken(user) {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing from the .env file.");
  }

  return jwt.sign(
    {
      id: user._id.toString(),
      email: user.email,
    },
    process.env.JWT_SECRET,
    { expiresIn: TOKEN_EXPIRY }
  );
}

function formatUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
  };
}

// Employee registration
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long.",
      });
    }

    if (name.trim().length > 80) {
      return res.status(400).json({
        success: false,
        message: "Name cannot exceed 80 characters.",
      });
    }

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
    });

    const token = createToken(user);

    res.cookie(COOKIE_NAME, token, getCookieOptions());

    return res.status(201).json({
      success: true,
      message: "Account created successfully.",
      user: formatUser(user),
    });
  } catch (error) {
    console.error("Registration error:", error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create your account.",
    });
  }
});

// Employee login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const token = createToken(user);

    res.cookie(COOKIE_NAME, token, getCookieOptions());

    return res.json({
      success: true,
      message: "Login successful.",
      user: formatUser(user),
    });
  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to log in.",
    });
  }
});

// Forgot password
router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;

    if (typeof email !== "string" || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter your email address.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Same response whether the account exists or not
    const genericMessage =
      "If an account exists with this email, a password reset link will be sent.";

    const user = await User.findOne({
      email: normalizedEmail,
    });

    if (!user) {
      return res.json({
        success: true,
        message: genericMessage,
      });
    }

    // Generate a secure random token
    const resetToken = crypto.randomBytes(32).toString("hex");

    // Store only its SHA-256 hash
    const hashedResetToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    // Token expires in 15 minutes
    user.resetPasswordToken = hashedResetToken;
    user.resetPasswordExpires = Date.now() + 15 * 60 * 1000;

    await user.save();

    const frontendUrl = process.env.FRONTEND_URL;

    if (!frontendUrl) {
      throw new Error("FRONTEND_URL is missing.");
    }

    const resetLink =
      `${frontendUrl.replace(/\/$/, "")}/reset-password/${resetToken}`;

    try {
     
await transporter.sendMail({
  from: `"EstateFollow" <${process.env.EMAIL_USER}>`,
  to: user.email,
  subject: "Reset Your EstateFollow Account Password",

  // Plain-text version for email clients
  text: `
Hello,

We received a request to reset the password associated with your EstateFollow account.

Use the link below to create a new password:

${resetLink}

This password reset link expires in 15 minutes and can only be used once.

If you did not request this password reset, you can safely ignore this email. Your current password will remain unchanged.

Regards,
Team EstateFollow
`,

  // Professional HTML email
  html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reset Your EstateFollow Password</title>
</head>

<body style="
  margin: 0;
  padding: 0;
  background-color: #f4f6f4;
  font-family: Arial, Helvetica, sans-serif;
">

  <!-- Email Container -->
  <table width="100%" cellpadding="0" cellspacing="0"
    style="background-color: #f4f6f4; padding: 35px 12px;">

    <tr>
      <td align="center">

        <table width="100%" cellpadding="0" cellspacing="0"
          style="
            max-width: 550px;
            background-color: #ffffff;
            border-radius: 10px;
            overflow: hidden;
            border: 1px solid #e5e7eb;
          ">

          <!-- Header -->
          <tr>
            <td align="center"
              style="
                background-color: #153E17;
                padding: 28px 20px;
              ">

              <h1 style="
                color: #ffffff;
                font-size: 25px;
                margin: 0;
                letter-spacing: 0.5px;
              ">
                EstateFollow
              </h1>

              <p style="
                color: #dce8dc;
                font-size: 11px;
                letter-spacing: 1.5px;
                margin: 8px 0 0;
              ">
                REAL ESTATE CUSTOMER MANAGEMENT
              </p>

            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 35px 30px;">

              <h2 style="
                color: #1f2937;
                font-size: 23px;
                margin: 0 0 20px;
              ">
                Reset your password
              </h2>

              <p style="
                color: #4b5563;
                font-size: 15px;
                line-height: 1.7;
              ">
                Hello,
              </p>

              <p style="
                color: #4b5563;
                font-size: 15px;
                line-height: 1.7;
              ">
                We received a request to reset the password
                associated with your EstateFollow account.
              </p>

              <p style="
                color: #4b5563;
                font-size: 15px;
                line-height: 1.7;
              ">
                Click the button below to create a new password:
              </p>

              <!-- Reset Button -->
              <table cellpadding="0" cellspacing="0"
                align="center"
                style="margin: 28px auto;">

                <tr>
                  <td align="center"
                    bgcolor="#153E17"
                    style="border-radius: 6px;">

                    <a href="${resetLink}"
                      target="_blank"
                      style="
                        display: inline-block;
                        padding: 15px 30px;
                        color: #ffffff;
                        text-decoration: none;
                        font-size: 15px;
                        font-weight: bold;
                        border-radius: 6px;
                      ">
                      Reset Password
                    </a>

                  </td>
                </tr>

              </table>

              <!-- Expiry Notice -->
              <table width="100%" cellpadding="0" cellspacing="0"
                style="
                  background-color: #f0f5f0;
                  border-left: 4px solid #153E17;
                  margin: 25px 0;
                ">

                <tr>
                  <td style="padding: 15px;">

                    <p style="
                      color: #374151;
                      font-size: 13px;
                      line-height: 1.6;
                      margin: 0;
                    ">
                      <strong>Security notice:</strong>
                      This link expires in 15 minutes and
                      can only be used once.
                    </p>

                  </td>
                </tr>

              </table>

              <p style="
                color: #6b7280;
                font-size: 13px;
                line-height: 1.7;
              ">
                If you did not request a password reset,
                you can safely ignore this email.
                Your current password will remain unchanged.
              </p>

              <p style="
                color: #4b5563;
                font-size: 14px;
                line-height: 1.6;
                margin-top: 28px;
              ">
                Regards,<br>
                <strong>Team EstateFollow</strong>
              </p>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center"
              style="
                background-color: #f8faf8;
                padding: 20px;
                border-top: 1px solid #e5e7eb;
              ">

              <p style="
                color: #9ca3af;
                font-size: 11px;
                line-height: 1.6;
                margin: 0;
              ">
                This is an automated security email.
                Please do not reply to this message.
              </p>

              <p style="
                color: #9ca3af;
                font-size: 11px;
                margin: 8px 0 0;
              ">
                © ${new Date().getFullYear()} EstateFollow
              </p>

            </td>
          </tr>

        </table>

      </td>
    </tr>

  </table>

</body>
</html>
`
});

    } catch (emailError) {
      // Invalidate token if email delivery fails
      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;
      await user.save();

      throw emailError;
    }

    return res.json({
      success: true,
      message: genericMessage,
    });
  } catch (error) {
    console.error("Forgot password error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to process your password reset request. Please try again later.",
    });
  }
});

// Reset password
router.post("/reset-password/:token", async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!token || typeof password !== "string") {
      return res.status(400).json({
        success: false,
        message: "Reset token and new password are required.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long.",
      });
    }

    // Hash the token received from the reset link
    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    // Find user with a valid, unexpired token
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: Date.now() },
    }).select("+resetPasswordToken +resetPasswordExpires +password");

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Password reset link is invalid or has expired.",
      });
    }

    // Hash the new password
    user.password = await bcrypt.hash(password, 12);

    // Invalidate reset token after successful use
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;

    await user.save();

    return res.json({
      success: true,
      message: "Password reset successfully. Please log in with your new password.",
    });
  } catch (error) {
    console.error("Reset password error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to reset your password.",
    });
  }
});

// Get current logged-in employee
router.get("/me", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      res.clearCookie(COOKIE_NAME, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite:
          process.env.NODE_ENV === "production" ? "none" : "lax",
        path: "/",
      });

      return res.status(401).json({
        success: false,
        message: "Employee account not found.",
      });
    }

    return res.json({
      success: true,
      user: formatUser(user),
    });
  } catch (error) {
    console.error("Current user error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to check login session.",
    });
  }
});

// Employee logout
router.post("/logout", (req, res) => {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite:
      process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
  });

  return res.json({
    success: true,
    message: "Logged out successfully.",
  });
});

module.exports = router;