
const express = require("express");
const crypto = require("crypto");
const mongoose = require("mongoose");

const Invoice = require("../models/Invoice");
const User = require("../models/User");

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

// Create a new invoice (Admin only)
router.post("/", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { clientId, description, amount, currency, dueDate } = req.body;

    // Check required fields
    if (
      !clientId ||
      !description ||
      amount === undefined ||
      amount === null ||
      !dueDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required invoice details",
      });
    }

    // Validate client ID
    if (!mongoose.isValidObjectId(clientId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid client ID",
      });
    }

    // Validate invoice amount
    const invoiceAmount = Number(amount);

    if (
      !Number.isFinite(invoiceAmount) ||
      invoiceAmount <= 0 ||
      Math.round(invoiceAmount * 100) !== invoiceAmount * 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid invoice amount",
      });
    }

    // Validate description
    if (typeof description !== "string" || !description.trim()) {
      return res.status(400).json({
        success: false,
        message: "Invoice description is required",
      });
    }

    // Validate currency
    const invoiceCurrency = (currency || "USD")
      .toString()
      .trim()
      .toUpperCase();

    if (!/^[A-Z]{3}$/.test(invoiceCurrency)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid three-letter currency code",
      });
    }

    // Validate due date
    const parsedDueDate = new Date(dueDate);

    if (Number.isNaN(parsedDueDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid due date",
      });
    }

    // Find the selected client
    const client = await User.findOne({
      _id: clientId,
      role: "client",
    });

    if (!client) {
      return res.status(404).json({
        success: false,
        message: "Client account not found",
      });
    }

    // Generate a unique invoice number
    const invoiceNumber = `INV-${Date.now()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    // Create and save the invoice
    const invoice = await Invoice.create({
      invoiceNumber,
      client: client._id,
      createdBy: req.user._id,
      description: description.trim(),
      amount: invoiceAmount,
      currency: invoiceCurrency,
      dueDate: parsedDueDate,
    });

    return res.status(201).json({
      success: true,
      message: "Invoice created successfully",
      invoice,
    });
  } catch (error) {
    console.error("Invoice creation error:", error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Invoice number already exists. Please try again.",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create invoice",
    });
  }
});

// Get invoices for the logged-in user
router.get("/", authMiddleware, async (req, res) => {
  try {
    let filter = {};

    // Admin can see all invoices
    if (req.user.role === "admin") {
      filter = {};
    } else if (req.user.role === "client") {
      // Client can only see their own invoices
      filter = { client: req.user._id };
    } else {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    const invoices = await Invoice.find(filter)
      .populate("client", "name email")
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: invoices.length,
      invoices,
    });
  } catch (error) {
    console.error("Fetch invoices error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch invoices",
    });
  }
});

// Get a single invoice by ID (IDOR protection)
router.get("/:invoiceId", authMiddleware, async (req, res) => {
  try {
    const { invoiceId } = req.params;

    // Validate invoice ID
    if (!mongoose.isValidObjectId(invoiceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid invoice ID",
      });
    }

    // Allow only Admin and Client roles
    if (!["admin", "client"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    // Find invoice
    const invoice = await Invoice.findById(invoiceId);

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found",
      });
    }

    // Client can access only their own invoice
    if (
      req.user.role === "client" &&
      invoice.client.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You cannot view this invoice",
      });
    }

    // Populate invoice details after ownership verification
    await invoice.populate("client", "name email");
    await invoice.populate("createdBy", "name email");

    return res.status(200).json({
      success: true,
      invoice,
    });
  } catch (error) {
    console.error("Fetch single invoice error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch invoice",
    });
  }
});

// Update invoice status (Admin only)
// Paid status can only be set by a verified Stripe webhook
router.patch(
  "/:invoiceId/status",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const { invoiceId } = req.params;
      const { status } = req.body;

      // Validate invoice ID
      if (!mongoose.isValidObjectId(invoiceId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid invoice ID",
        });
      }

      // Prevent manual payment confirmation
      if (status === "Paid") {
        return res.status(403).json({
          success: false,
          message: "Payment can only be confirmed by Stripe webhook",
        });
      }

      // Allow only supported non-payment statuses
      const allowedStatuses = ["Pending", "Overdue"];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid invoice status",
        });
      }

      // Find invoice
      const invoice = await Invoice.findById(invoiceId);

      if (!invoice) {
        return res.status(404).json({
          success: false,
          message: "Invoice not found",
        });
      }

      // Do not change an already paid invoice
      if (invoice.status === "Paid") {
        return res.status(400).json({
          success: false,
          message: "A paid invoice cannot be changed",
        });
      }

      invoice.status = status;
      invoice.paidAt = null;

      await invoice.save();

      return res.status(200).json({
        success: true,
        message: "Invoice status updated successfully",
        invoice,
      });
    } catch (error) {
      console.error("Invoice status update error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to update invoice status",
      });
    }
  }
);

module.exports = router;
