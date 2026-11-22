
const mongoose = require("mongoose");

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      required: [true, "Invoice number is required"],
      unique: true,
      trim: true,
    },

    // The client who will receive and pay this invoice
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Client is required"],
    },

    // Keep track of the admin who created the invoice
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

    // Store the invoice amount in the selected currency.
    // Convert it to the smallest currency unit when creating Stripe checkout.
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

    stripeCheckoutSessionId: {
      type: String,
      default: null,
    },

    stripePaymentIntentId: {
      type: String,
      default: null,
    },

    // Store the generated PDF location for future downloads.
    receiptPath: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// These indexes make invoice lookups more efficient.
invoiceSchema.index({ client: 1, status: 1 });
invoiceSchema.index({ createdBy: 1 });

const Invoice =
  mongoose.models.Invoice ||
  mongoose.model("Invoice", invoiceSchema);

module.exports = Invoice;
