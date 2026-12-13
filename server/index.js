const dns = require("node:dns");

dns.setServers(["8.8.8.8", "1.1.1.1"]);


const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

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

    notes: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// Customer Model
const Customer = mongoose.model("Customer", customerSchema);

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
      customers: customers.map((customer) => ({
        ...customer.toObject(),
        id: customer._id.toString(),
      })),
    });
  } catch (error) {
    console.error("Error fetching customers:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch customers",
    });
  }
});

// Add a Customer
app.post("/api/customers", async (req, res) => {
  try {
    const {
      name,
      phone,
      propertyType,
      location,
      followUpDate,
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

    // Create new customer
    const newCustomer = await Customer.create({
      name: name.trim(),
      phone: phone.trim(),
      propertyType: propertyType || "",
      location: location || "",
      followUpDate: followUpDate || "",
      notes: notes || "",
    });

    res.status(201).json({
      success: true,
      message: "Customer added successfully",
      customer: {
        ...newCustomer.toObject(),
        id: newCustomer._id.toString(),
      },
    });
  } catch (error) {
    console.error("Error adding customer:", error);

    res.status(500).json({
      success: false,
      message: "Failed to add customer",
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
