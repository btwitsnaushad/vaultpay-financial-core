
const express = require("express");
const crypto = require("crypto");
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

const Invoice = require("../models/Invoice");
const User = require("../models/User");
const stripe = require("../stripe");
const generateReceipt = require("../receipt");

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

// Create a new invoice (Admin only)
router.post("/", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { clientId, description, amount, currency, dueDate } = req.body;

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

    if (!mongoose.isValidObjectId(clientId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid client ID",
      });
    }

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

    if (typeof description !== "string" || !description.trim()) {
      return res.status(400).json({
        success: false,
        message: "Invoice description is required",
      });
    }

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

    const parsedDueDate = new Date(dueDate);

    if (Number.isNaN(parsedDueDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid due date",
      });
    }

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

    const invoiceNumber = `INV-${Date.now()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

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

    if (req.user.role === "admin") {
      filter = {};
    } else if (req.user.role === "client") {
      filter = {
        client: req.user._id,
      };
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

    if (!mongoose.isValidObjectId(invoiceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid invoice ID",
      });
    }

    if (!["admin", "client"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    const invoice = await Invoice.findById(invoiceId);

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found",
      });
    }

    if (
      req.user.role === "client" &&
      invoice.client.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You cannot view this invoice",
      });
    }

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

// Create Stripe Checkout Session (Client only)
router.post("/:invoiceId/checkout", authMiddleware, async (req, res) => {
  try {
    const { invoiceId } = req.params;

    if (!mongoose.isValidObjectId(invoiceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid invoice ID",
      });
    }

    if (req.user.role !== "client") {
      return res.status(403).json({
        success: false,
        message: "Only clients can pay invoices",
      });
    }

    const invoice = await Invoice.findById(invoiceId);

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found",
      });
    }

    if (invoice.client.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You cannot pay this invoice",
      });
    }

    if (invoice.status === "Paid") {
      return res.status(400).json({
        success: false,
        message: "This invoice has already been paid",
      });
    }

    if (!["Pending", "Overdue"].includes(invoice.status)) {
      return res.status(400).json({
        success: false,
        message: "This invoice cannot be paid",
      });
    }

    const clientUrl = process.env.CLIENT_URL;

    if (!clientUrl) {
      return res.status(500).json({
        success: false,
        message: "Client URL is not configured",
      });
    }

    // Reuse an existing open Checkout Session
    if (invoice.stripeCheckoutSessionId) {
      const existingSession = await stripe.checkout.sessions.retrieve(
        invoice.stripeCheckoutSessionId
      );

      if (existingSession.status === "open" && existingSession.url) {
        return res.status(200).json({
          success: true,
          message: "Existing checkout session retrieved",
          checkoutUrl: existingSession.url,
        });
      }
    }

    // Create a new Stripe Checkout Session
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: invoice.currency.toLowerCase(),
            product_data: {
              name: invoice.invoiceNumber,
              description: invoice.description,
            },
            unit_amount: Math.round(invoice.amount * 100),
          },
          quantity: 1,
        },
      ],
      metadata: {
        invoiceId: invoice._id.toString(),
        invoiceNumber: invoice.invoiceNumber,
      },
      payment_intent_data: {
        metadata: {
          invoiceId: invoice._id.toString(),
          invoiceNumber: invoice.invoiceNumber,
        },
      },
      success_url: `${clientUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${clientUrl}/payment/cancel`,
    });

    invoice.stripeCheckoutSessionId = session.id;
    await invoice.save();

    return res.status(200).json({
      success: true,
      message: "Checkout session created successfully",
      checkoutUrl: session.url,
    });
  } catch (error) {
    console.error("Stripe checkout error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to create Stripe checkout session",
    });
  }
});

// Download a paid invoice receipt (Admin or invoice owner)
router.get("/:invoiceId/receipt", authMiddleware, async (req, res) => {
  try {
    const { invoiceId } = req.params;

    if (!mongoose.isValidObjectId(invoiceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid invoice ID",
      });
    }

    if (!["admin", "client"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    // Populate client details required by the PDF generator.
    const invoice = await Invoice.findById(invoiceId).populate(
      "client",
      "name email"
    );

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found",
      });
    }

    // Clients can download only their own receipts.
    if (
      req.user.role === "client" &&
      (!invoice.client ||
        invoice.client._id.toString() !== req.user._id.toString())
    ) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You cannot download this receipt",
      });
    }

    if (invoice.status !== "Paid") {
      return res.status(404).json({
        success: false,
        message: "Receipt is not available yet",
      });
    }

    if (!invoice.client) {
      return res.status(400).json({
        success: false,
        message: "Invoice client details are not available",
      });
    }

    const receiptDirectory = path.resolve(__dirname, "../receipts");
    let receiptFile = null;

    // Check whether the saved receipt file still exists.
    if (invoice.receiptPath) {
      const storedFileName = path.basename(
        invoice.receiptPath.replace(/\\/g, "/")
      );

      const existingFile = path.resolve(
        receiptDirectory,
        storedFileName
      );

      if (
        existingFile.startsWith(receiptDirectory + path.sep) &&
        fs.existsSync(existingFile) &&
        fs.statSync(existingFile).isFile()
      ) {
        receiptFile = existingFile;
      }
    }

    // Regenerate the PDF when the saved file is missing.
    if (!receiptFile) {
      console.log(
        "Receipt PDF missing. Regenerating for:",
        invoice.invoiceNumber
      );

      const receipt = await generateReceipt(invoice);

      const generatedFileName = path.basename(
        receipt.filePath.replace(/\\/g, "/")
      );

      const generatedFile = path.resolve(
        receiptDirectory,
        generatedFileName
      );

      if (
        !generatedFile.startsWith(receiptDirectory + path.sep) ||
        !fs.existsSync(generatedFile) ||
        !fs.statSync(generatedFile).isFile()
      ) {
        throw new Error("Generated receipt PDF could not be found");
      }

      invoice.receiptPath = generatedFile;
      await invoice.save();

      receiptFile = generatedFile;

      console.log("Receipt PDF regenerated:", receipt.fileName);
    }

    return res.download(
      receiptFile,
      `${invoice.invoiceNumber}-receipt.pdf`,
      (error) => {
        if (error) {
          console.error("Receipt download stream error:", error.message);

          if (!res.headersSent) {
            res.status(500).json({
              success: false,
              message: "Unable to download receipt",
            });
          }
        }
      }
    );
  } catch (error) {
    console.error("Receipt download error:", error.message);

    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message: "Unable to download receipt",
      });
    }
  }
});

// Update invoice status (Admin only)
// Paid status can only be set by a verified Stripe webhook.
router.patch(
  "/:invoiceId/status",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const { invoiceId } = req.params;
      const { status } = req.body;

      if (!mongoose.isValidObjectId(invoiceId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid invoice ID",
        });
      }

      // Never allow manual payment confirmation.
      if (status === "Paid") {
        return res.status(403).json({
          success: false,
          message: "Payment can only be confirmed by Stripe webhook",
        });
      }

      const allowedStatuses = ["Pending", "Overdue"];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid invoice status",
        });
      }

      const invoice = await Invoice.findById(invoiceId);

      if (!invoice) {
        return res.status(404).json({
          success: false,
          message: "Invoice not found",
        });
      }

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
