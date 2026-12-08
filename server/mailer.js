
const { Resend } = require("resend");
const fs = require("fs");

const resend = new Resend(process.env.RESEND_API_KEY);

const sendReceiptEmail = async (invoice, receipt) => {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY is missing");
  }

  if (!process.env.EMAIL_FROM) {
    throw new Error("EMAIL_FROM is missing");
  }

  console.log("Preparing receipt email for:", invoice.client.email);

  const pdfBuffer = fs.readFileSync(receipt.filePath);

  console.log("PDF attachment loaded successfully");

  try {
    console.log("Sending receipt through Resend...");

    const { data, error } = await resend.emails.send({
      from: process.env.EMAIL_FROM,
      to: [invoice.client.email],
      subject: `Payment Receipt - ${invoice.invoiceNumber}`,
      text: `Hello ${invoice.client.name},

Your payment has been received successfully.

Invoice Number: ${invoice.invoiceNumber}
Amount: ${invoice.currency} ${invoice.amount.toFixed(2)}
Status: ${invoice.status}

Please find your PDF payment receipt attached.

Thank you,
Nexus Corporate Services`,
      attachments: [
        {
          filename: receipt.fileName,
          content: pdfBuffer.toString("base64"),
        },
      ],
    });

    if (error) {
      console.error("Resend API error:", error);
      throw new Error(error.message);
    }

    console.log("Resend email accepted successfully:", data?.id);

    return data;
  } catch (error) {
    console.error("Receipt email failed:", error);
    throw error;
  }
};

module.exports = sendReceiptEmail;
