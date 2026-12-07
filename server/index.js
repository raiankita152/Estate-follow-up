const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Temporary storage. MongoDB will replace this later.
let customers = [];

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "EstateFollow API is running",
  });
});

// Get all customers
app.get("/api/customers", (req, res) => {
  res.json({
    success: true,
    customers,
  });
});

// Add a customer
app.post("/api/customers", (req, res) => {
  const { name, phone, propertyType, location, followUpDate, notes } =
    req.body;

  if (!name?.trim() || !phone?.trim()) {
    return res.status(400).json({
      success: false,
      message: "Customer name and phone number are required",
    });
  }

  const newCustomer = {
    id: Date.now().toString(),
    name: name.trim(),
    phone: phone.trim(),
    propertyType: propertyType || "",
    location: location || "",
    followUpDate: followUpDate || "",
    notes: notes || "",
  };

  customers.push(newCustomer);

  res.status(201).json({
    success: true,
    message: "Customer added successfully",
    customer: newCustomer,
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`EstateFollow server running at http://localhost:${PORT}`);
});