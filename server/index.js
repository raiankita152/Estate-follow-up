
const dns = require("node:dns");

dns.setServers(["8.8.8.8", "1.1.1.1"]);

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const cookieParser = require("cookie-parser");

const {
  createCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent,
} = require("./services/googleCalendar");

require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;

const authMiddleware = require("./middleware/authMiddleware");

// Allowed property types
const ALLOWED_PROPERTY_TYPES = [
  "Residential",
  "Commercial",
  "Plot Freehold",
  "Plot Authority",
  "Studio Apartment",
];

// Validation helpers

function getTodayInIndia() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = {};

  for (const part of parts) {
    if (part.type !== "literal") {
      values[part.type] = part.value;
    }
  }

  return `${values.year}-${values.month}-${values.day}`;
}

function isValidDate(dateString) {
  if (
    typeof dateString !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(dateString)
  ) {
    return false;
  }

  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function validateFollowUp(date, time) {
  if (typeof date !== "string" || !date.trim()) {
    return "Follow-up date is required";
  }

  if (!isValidDate(date)) {
    return "Please provide a valid follow-up date";
  }

  if (date < getTodayInIndia()) {
    return "Follow-up date cannot be in the past";
  }

  if (
    typeof time !== "string" ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)
  ) {
    return "Please provide a valid follow-up time";
  }

  return null;
}

function validateCustomerFields({
  name,
  phone,
  propertyType,
  location,
  followUpDate,
  followUpTime,
}) {
  if (typeof name !== "string" || !name.trim()) {
    return "Customer name is required";
  }

  if (typeof phone !== "string" || !/^[6-9]\d{9}$/.test(phone.trim())) {
    return "Please enter a valid 10-digit Indian mobile number";
  }

  if (
    typeof propertyType !== "string" ||
    !ALLOWED_PROPERTY_TYPES.includes(propertyType)
  ) {
    return "Please select a valid property type";
  }

  if (typeof location !== "string" || !location.trim()) {
    return "Customer location is required";
  }

  return validateFollowUp(followUpDate, followUpTime);
}

// Middleware
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());

// MongoDB connection for Vercel and local development
let dbConnectionPromise = null;

async function ensureDatabaseConnection() {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing");
  }

  if (!dbConnectionPromise) {
    dbConnectionPromise = mongoose
      .connect(process.env.MONGO_URI)
      .catch((error) => {
        dbConnectionPromise = null;
        throw error;
      });
  }

  await dbConnectionPromise;
}

// Ensure database is connected before handling API requests
app.use(async (req, res, next) => {
  try {
    await ensureDatabaseConnection();
    next();
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);

    res.status(503).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

// Authentication routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/auth", require("./routes/googleAuth"));

// Protect all customer API routes
app.use("/api/customers", authMiddleware);

// Customer Schema
const customerSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
    },

    propertyType: {
      type: String,
      default: "",
    },

    location: {
      type: String,
      default: "",
    },

    followUpDate: {
      type: String,
      default: "",
    },

    followUpTime: {
      type: String,
      default: "",
    },

    followUpStatus: {
      type: String,
      enum: ["pending", "completed"],
      default: "pending",
    },

    completedAt: {
      type: Date,
      default: null,
    },

    googleCalendarEventId: {
      type: String,
      default: "",
    },

    notes: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

const Customer = mongoose.model("Customer", customerSchema);

// Helper: format customer response
function formatCustomer(customer) {
  return {
    ...customer.toObject(),
    id: customer._id.toString(),
  };
}

// Home route
app.get("/", (req, res) => {
  res.send("EstateFollow Backend is Running!");
});

// Health Check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "EstateFollow API is running",
    database:
      mongoose.connection.readyState === 1
        ? "Connected"
        : "Disconnected",
  });
});

// Get logged-in employee's customers
app.get("/api/customers", async (req, res) => {
  try {
    const customers = await Customer.find({
      userId: req.user.id,
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      customers: customers.map(formatCustomer),
    });
  } catch (error) {
    console.error("Error fetching customers:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch customers",
    });
  }
});

// Add a customer
app.post("/api/customers", async (req, res) => {
  try {
    const {
      name,
      phone,
      propertyType,
      location,
      followUpDate,
      followUpTime,
      notes,
    } = req.body;

    const validationError = validateCustomerFields({
      name,
      phone,
      propertyType,
      location,
      followUpDate,
      followUpTime,
    });

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    if (notes !== undefined && typeof notes !== "string") {
      return res.status(400).json({
        success: false,
        message: "Notes must be text",
      });
    }

    const newCustomer = await Customer.create({
      userId: req.user.id,
      name: name.trim(),
      phone: phone.trim(),
      propertyType,
      location: location.trim(),
      followUpDate,
      followUpTime,
      notes: notes?.trim() || "",
    });

    let calendarEventCreated = false;
    let calendarMessage = "Customer saved, but Calendar event was not created";

    try {
      const eventId = await createCalendarEvent(newCustomer, req.user.id);

      newCustomer.googleCalendarEventId = eventId;
      await newCustomer.save();

      calendarEventCreated = true;
      calendarMessage = "Google Calendar event created successfully";
    } catch (calendarError) {
      console.error(
        "Google Calendar event creation failed:",
        calendarError.message
      );

      calendarMessage =
        "Customer saved, but Google Calendar event could not be created";
    }

    res.status(201).json({
      success: true,
      message: "Customer added successfully",
      customer: formatCustomer(newCustomer),
      calendarEventCreated,
      calendarMessage,
    });
  } catch (error) {
    console.error("Error adding customer:", error);

    res.status(500).json({
      success: false,
      message: "Failed to add customer",
    });
  }
});

// Reschedule follow-up
app.patch("/api/customers/:id/follow-up", async (req, res) => {
  try {
    const { id } = req.params;
    const { followUpDate, followUpTime } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID",
      });
    }

    const validationError = validateFollowUp(
      followUpDate,
      followUpTime
    );

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const customer = await Customer.findOne({
      _id: id,
      userId: req.user.id,
    });

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    const previousEventId = customer.googleCalendarEventId;

    customer.followUpDate = followUpDate;
    customer.followUpTime = followUpTime;
    customer.followUpStatus = "pending";
    customer.completedAt = null;

    // Save customer changes before attempting Calendar sync.
    await customer.save();

    let calendarSynced = false;
    let calendarMessage = "Follow-up saved, but Calendar sync failed.";

    try {
      if (previousEventId) {
        await updateCalendarEvent(
          previousEventId,
          customer,
          req.user.id
        );

        calendarSynced = true;
        calendarMessage = "Follow-up saved and Calendar event updated.";
      } else {
        const newEventId = await createCalendarEvent(
          customer,
          req.user.id
        );

        customer.googleCalendarEventId = newEventId;
        await customer.save();

        calendarSynced = true;
        calendarMessage = "Follow-up saved and Calendar event created.";
      }
    } catch (calendarError) {
      console.error(
        "Calendar reschedule sync failed:",
        calendarError.message
      );

      calendarMessage =
        `Follow-up saved, but Calendar sync failed: ${calendarError.message}`;
    }

    return res.json({
      success: true,
      message: "Follow-up rescheduled successfully",
      customer: formatCustomer(customer),
      calendarSynced,
      calendarMessage,
    });
  } catch (error) {
    console.error("Error rescheduling follow-up:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to save follow-up changes",
    });
  }
});

// Mark follow-up as completed
app.patch("/api/customers/:id/complete", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID",
      });
    }

    const customer = await Customer.findOne({
      _id: id,
      userId: req.user.id,
    });

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    const previousEventId = customer.googleCalendarEventId;

    customer.followUpStatus = "completed";
    customer.completedAt = new Date();

    // Save completion first.
    await customer.save();

    let calendarSynced = !previousEventId;
    let calendarMessage = previousEventId
      ? "Follow-up completed. Calendar event removal is pending."
      : "Follow-up completed. No Calendar event was linked.";

    if (previousEventId) {
      try {
        await deleteCalendarEvent(previousEventId, req.user.id);

        customer.googleCalendarEventId = "";
        await customer.save();

        calendarSynced = true;
        calendarMessage =
          "Follow-up completed and Calendar event removed.";
      } catch (calendarError) {
        console.error(
          "Calendar deletion after completion failed:",
          calendarError.message
        );

        calendarMessage =
          `Follow-up completed, but Calendar event removal failed: ${calendarError.message}`;
      }
    }

    return res.json({
      success: true,
      message: "Follow-up marked as completed",
      customer: formatCustomer(customer),
      calendarEventDeleted: calendarSynced,
      calendarSynced,
      calendarMessage,
    });
  } catch (error) {
    console.error("Error completing follow-up:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to complete follow-up",
    });
  }
});

// Edit customer details
app.put("/api/customers/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { name, phone, propertyType, location, notes = "" } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid customer ID" });
    }

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ success: false, message: "Customer name is required" });
    }

    if (typeof phone !== "string" || !/^[6-9]\d{9}$/.test(phone.trim())) {
      return res.status(400).json({ success: false, message: "Please enter a valid 10-digit Indian mobile number" });
    }

    if (!ALLOWED_PROPERTY_TYPES.includes(propertyType)) {
      return res.status(400).json({ success: false, message: "Please select a valid property type" });
    }

    if (typeof location !== "string" || !location.trim()) {
      return res.status(400).json({ success: false, message: "Customer location is required" });
    }

    if (typeof notes !== "string") {
      return res.status(400).json({ success: false, message: "Notes must be text" });
    }

    const customer = await Customer.findOne({ _id: id, userId: req.user.id });

    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer not found" });
    }

    customer.set({
      name: name.trim(),
      phone: phone.trim(),
      propertyType,
      location: location.trim(),
      notes: notes.trim(),
    });
    await customer.save();

    let calendarSynced = true;

    if (customer.googleCalendarEventId) {
      try {
        await updateCalendarEvent(customer.googleCalendarEventId, customer, req.user.id);
      } catch (calendarError) {
        calendarSynced = false;
        console.error("Calendar update after edit failed:", calendarError.message);
      }
    }

    return res.json({ success: true, customer: formatCustomer(customer), calendarSynced });
  } catch (error) {
    console.error("Error updating customer:", error);
    return res.status(500).json({ success: false, message: "Failed to update customer" });
  }
});

// Delete customer
app.delete("/api/customers/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid customer ID" });
    }

    const customer = await Customer.findOne({ _id: id, userId: req.user.id });

    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer not found" });
    }

    let calendarSynced = true;

    if (customer.googleCalendarEventId) {
      try {
        await deleteCalendarEvent(customer.googleCalendarEventId, req.user.id);
      } catch (calendarError) {
        calendarSynced = false;
        console.error("Calendar removal before delete failed:", calendarError.message);
      }
    }

    await customer.deleteOne();

    return res.json({ success: true, calendarSynced });
  } catch (error) {
    console.error("Error deleting customer:", error);
    return res.status(500).json({ success: false, message: "Failed to delete customer" });
  }
});

// Connect MongoDB and start server
// Start server locally
const startServer = async () => {
  try {
    await ensureDatabaseConnection();

    console.log("MongoDB Atlas connected successfully!");

    app.listen(PORT, () => {
      console.log(
        `EstateFollow server running at http://localhost:${PORT}`
      );
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

// Export Express app for Vercel
module.exports = app;

// Start only during local development
if (require.main === module) {
  startServer();
}
