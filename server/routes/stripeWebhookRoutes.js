
const fs = require("fs");
const express = require("express");
const mongoose = require("mongoose");
const path = require("path");

const stripe = require("../stripe");
const Invoice = require("../models/Invoice");
const generateReceipt = require("../receipt");
const sendReceiptEmail = require("../mailer");

const router = express.Router();

// Stripe requires the original raw request body for signature verification.
router.post(
  "/stripe",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    const signature = req.headers["stripe-signature"];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!webhookSecret) {
      console.error("STRIPE_WEBHOOK_SECRET is missing");
      return res.status(500).send("Webhook configuration error");
    }

    let event;

    // Verify the Stripe webhook signature.
    try {
      event = stripe.webhooks.constructEvent(
        req.body,
        signature,
        webhookSecret
      );
    } catch (error) {
      console.error(
        "Stripe webhook signature verification failed:",
        error.message
      );

      return res.status(400).send("Invalid webhook signature");
    }

    try {
      // Handle completed Checkout payments.
      if (event.type === "checkout.session.completed") {
        const session = event.data.object;

        // Confirm that this is a successfully completed payment.
        if (
          session.mode !== "payment" ||
          session.payment_status !== "paid"
        ) {
          return res.status(200).json({
            received: true,
            message: "Payment is not completed yet",
          });
        }

        const invoiceId = session.metadata?.invoiceId;

        if (!mongoose.isValidObjectId(invoiceId)) {
          return res.status(400).send("Invalid invoice reference");
        }

        // Fetch the invoice and registered client details.
        const invoice = await Invoice.findById(invoiceId).populate(
          "client",
          "name email"
        );

        if (!invoice) {
          return res.status(404).send("Invoice not found");
        }

        if (!invoice.client || !invoice.client.email) {
          return res.status(400).send("Invoice client email not found");
        }

        // Verify that the Checkout Session belongs to this invoice.
        if (invoice.stripeCheckoutSessionId !== session.id) {
          return res.status(400).send(
            "Checkout session does not match invoice"
          );
        }

        // Verify the payment amount and currency.
        const expectedAmount = Math.round(invoice.amount * 100);
        const expectedCurrency = invoice.currency.toLowerCase();

        if (
          session.amount_total !== expectedAmount ||
          session.currency !== expectedCurrency
        ) {
          return res.status(400).send(
            "Payment amount or currency mismatch"
          );
        }

        // Update the invoice payment status only once.
        if (invoice.status !== "Paid") {
          invoice.status = "Paid";
          invoice.paidAt = new Date();

          invoice.stripePaymentIntentId =
            typeof session.payment_intent === "string"
              ? session.payment_intent
              : session.payment_intent?.id || null;

          await invoice.save();

          console.log("Invoice marked as Paid:", invoice.invoiceNumber);
        }

        // Regenerate the receipt if its saved file is missing.
        if (
          !invoice.receiptPath ||
          !fs.existsSync(invoice.receiptPath)
        ) {
          console.log(
            "Receipt PDF missing. Generating a new receipt..."
          );

          const receipt = await generateReceipt(invoice);

          invoice.receiptPath = receipt.filePath;
          await invoice.save();

          console.log("PDF receipt generated:", receipt.fileName);
        }

        // Send the receipt email only if it has not been sent.
        if (!invoice.receiptEmailSent) {
          const receipt = {
            filePath: invoice.receiptPath,
            fileName: path.basename(invoice.receiptPath),
          };

          await sendReceiptEmail(invoice, receipt);

          // Save the email status only after successful delivery.
          invoice.receiptEmailSent = true;
          await invoice.save();

          console.log(
            "Receipt email sent successfully to:",
            invoice.client.email
          );
        }
      }

      return res.status(200).json({
        received: true,
      });
    } catch (error) {
      console.error(
        "Stripe webhook processing error:",
        error.message
      );

      return res.status(500).send("Webhook processing failed");
    }
  }
);

module.exports = router;
