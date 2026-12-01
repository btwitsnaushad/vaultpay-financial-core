
const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const User = require("../models/User");

const router = express.Router();

// Return details of the currently logged-in user
router.get("/me", authMiddleware, (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
});

// Get all client accounts (Admin only)
router.get("/", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const clients = await User.find({ role: "client" })
      .select("name email")
      .sort({ name: 1 });

    return res.status(200).json({
      success: true,
      count: clients.length,
      clients,
    });
  } catch (error) {
    console.error("Fetch clients error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch clients",
    });
  }
});

module.exports = router;
