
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

// Middleware
app.use(cors());
app.use(express.json());
app.use(cookieParser());

app.use("/api/auth", require("./routes/googleAuth"));

// Customer Schema
const customerSchema = new mongoose.Schema(
  {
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

// Get All Customers
app.get("/api/customers", async (req, res) => {
  try {
    const customers = await Customer.find().sort({ createdAt: -1 });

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


// Add a Customer and create Google Calendar event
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

    // Validate required fields
    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof phone !== "string" ||
      !phone.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Customer name and phone number are required",
      });
    }

    // Validate date format
    if (
      followUpDate &&
      (typeof followUpDate !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(followUpDate))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid follow-up date format",
      });
    }

    // Validate time format
    if (
      followUpTime &&
      (typeof followUpTime !== "string" ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(followUpTime))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid follow-up time format",
      });
    }

    // Save customer in MongoDB first
    const newCustomer = await Customer.create({
      name: name.trim(),
      phone: phone.trim(),
      propertyType: propertyType || "",
      location: location || "",
      followUpDate: followUpDate || "",
      followUpTime: followUpTime || "",
      notes: notes || "",
    });

    let calendarEventCreated = false;
    let calendarMessage = "No follow-up date and time provided";

    // Create Google Calendar event only when both date and time exist
    if (followUpDate && followUpTime) {
      try {
        const eventId = await createCalendarEvent(newCustomer);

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



// Reschedule or edit a follow-up and sync Google Calendar
app.patch("/api/customers/:id/follow-up", async (req, res) => {
  try {
    const { id } = req.params;
    const { followUpDate, followUpTime = "" } = req.body;

    // Validate customer ID
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID",
      });
    }

    // Validate date and time types
    if (
      typeof followUpDate !== "string" ||
      typeof followUpTime !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Follow-up date and time must be strings",
      });
    }

    // Validate date format
    if (
      followUpDate &&
      !/^\d{4}-\d{2}-\d{2}$/.test(followUpDate)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid follow-up date format",
      });
    }

    // Validate time format
    if (
      followUpTime &&
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(followUpTime)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid follow-up time format",
      });
    }

    // Find existing customer
    const customer = await Customer.findById(id);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    const previousEventId = customer.googleCalendarEventId;

    // Update follow-up details
    customer.followUpDate = followUpDate;
    customer.followUpTime = followUpTime;
    customer.followUpStatus = "pending";
    customer.completedAt = null;

    // If both date and time are available, sync Calendar
    if (followUpDate && followUpTime) {
      if (previousEventId) {
        try {
          await updateCalendarEvent(
            previousEventId,
            customer
          );
        } catch (error) {
          console.error(
            "Google Calendar update failed:",
            error.message
          );

          return res.status(502).json({
            success: false,
            message:
              "Calendar event could not be updated. Customer follow-up was not changed.",
          });
        }
      } else {
        try {
          const newEventId = await createCalendarEvent(customer);
          customer.googleCalendarEventId = newEventId;
        } catch (error) {
          console.error(
            "Google Calendar creation failed:",
            error.message
          );

          return res.status(502).json({
            success: false,
            message:
              "Calendar event could not be created. Customer follow-up was not changed.",
          });
        }
      }
    } else if (previousEventId) {
      // No complete date/time: remove existing Calendar event
      try {
        await deleteCalendarEvent(previousEventId);
        customer.googleCalendarEventId = "";
      } catch (error) {
        console.error(
          "Google Calendar deletion failed:",
          error.message
        );

        return res.status(502).json({
          success: false,
          message:
            "Calendar event could not be deleted. Customer follow-up was not changed.",
        });
      }
    }

    // Save updated customer
    await customer.save();

    res.json({
      success: true,
      message: "Follow-up rescheduled successfully",
      customer: formatCustomer(customer),
      calendarEventId: customer.googleCalendarEventId,
    });
  } catch (error) {
    console.error("Error rescheduling follow-up:", error);

    res.status(500).json({
      success: false,
      message: "Failed to reschedule follow-up",
    });
  }
});

// Mark follow-up as completed and remove pending Calendar event
app.patch("/api/customers/:id/complete", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID",
      });
    }

    const customer = await Customer.findById(id);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    // Delete the pending Google Calendar event first
    if (customer.googleCalendarEventId) {
      try {
        await deleteCalendarEvent(
          customer.googleCalendarEventId
        );

        customer.googleCalendarEventId = "";
      } catch (calendarError) {
        console.error(
          "Google Calendar deletion failed:",
          calendarError.message
        );

        return res.status(502).json({
          success: false,
          message:
            "Could not remove the Google Calendar event. Follow-up was not marked completed.",
        });
      }
    }

    // Update customer status
    customer.followUpStatus = "completed";
    customer.completedAt = new Date();

    await customer.save();

    res.json({
      success: true,
      message: "Follow-up marked as completed",
      customer: formatCustomer(customer),
      calendarEventDeleted: true,
    });
  } catch (error) {
    console.error("Error completing follow-up:", error);

    res.status(500).json({
      success: false,
      message: "Failed to complete follow-up",
    });
  }
});


// Connect MongoDB and Start Server
const startServer = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing from the .env file");
    }

    await mongoose.connect(process.env.MONGO_URI);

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

startServer();
