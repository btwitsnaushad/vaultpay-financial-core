
const nodemailer = require("nodemailer");

// Configure Gmail for sending receipt emails
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Send the generated PDF receipt to the client
const sendReceiptEmail = async (invoice, receipt) => {
  const mailOptions = {
    from: `"Nexus Corporate Services" <${process.env.EMAIL_USER}>`,
    to: invoice.client.email,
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
        path: receipt.filePath,
        contentType: "application/pdf",
      },
    ],
  };

  return transporter.sendMail(mailOptions);
};

module.exports = sendReceiptEmail;
