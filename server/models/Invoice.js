
const mongoose = require("mongoose");

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      required: [true, "Invoice number is required"],
      unique: true,
      trim: true,
    },

    // Client who receives and pays the invoice
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Client is required"],
    },

    // Admin who creates the invoice
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Invoice creator is required"],
    },

    description: {
      type: String,
      required: [true, "Invoice description is required"],
      trim: true,
    },

    // Invoice amount in the selected currency
    amount: {
      type: Number,
      required: [true, "Invoice amount is required"],
      min: [0.01, "Amount must be greater than zero"],
    },

    currency: {
      type: String,
      default: "USD",
      uppercase: true,
      trim: true,
    },

    status: {
      type: String,
      enum: ["Pending", "Paid", "Overdue"],
      default: "Pending",
    },

    dueDate: {
      type: Date,
      required: [true, "Due date is required"],
    },

    paidAt: {
      type: Date,
      default: null,
    },

    // Stripe Checkout Session ID
    stripeCheckoutSessionId: {
      type: String,
      default: null,
    },

    // Stripe Payment Intent ID
    stripePaymentIntentId: {
      type: String,
      default: null,
    },

    // Generated PDF receipt location
    receiptPath: {
      type: String,
      default: null,
    },

    // Track successful receipt email delivery
    receiptEmailSent: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for faster invoice queries
invoiceSchema.index({ client: 1, status: 1 });
invoiceSchema.index({ createdBy: 1 });

const Invoice =
  mongoose.models.Invoice ||
  mongoose.model("Invoice", invoiceSchema);

module.exports = Invoice;
