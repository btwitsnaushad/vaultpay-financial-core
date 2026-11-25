
const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");

// Generate a PDF receipt for a successfully paid invoice
const generateReceipt = (invoice) => {
  return new Promise((resolve, reject) => {
    try {
      const receiptsFolder = path.join(__dirname, "receipts");

      // Create the receipts folder if it does not exist
      if (!fs.existsSync(receiptsFolder)) {
        fs.mkdirSync(receiptsFolder, { recursive: true });
      }

      const fileName = `receipt-${invoice.invoiceNumber}.pdf`;
      const filePath = path.join(receiptsFolder, fileName);

      const doc = new PDFDocument({
        size: "A4",
        margin: 50,
      });

      const stream = fs.createWriteStream(filePath);

      doc.pipe(stream);

      // Company branding
      doc
        .fontSize(22)
        .font("Helvetica-Bold")
        .text("NEXUS CORPORATE SERVICES", { align: "center" });

      doc
        .moveDown(0.5)
        .fontSize(11)
        .font("Helvetica")
        .text("Payment Receipt", { align: "center" });

      doc.moveDown(2);

      // Paid stamp
      doc
        .fontSize(24)
        .font("Helvetica-Bold")
        .fillColor("green")
        .text("PAID", { align: "right" });

      doc.fillColor("black");

      doc.moveDown(2);

      // Invoice details
      doc.fontSize(12).font("Helvetica-Bold");
      doc.text("Invoice Details");

      doc.moveDown(0.8);

      doc.font("Helvetica");

      doc.text(`Invoice Number: ${invoice.invoiceNumber}`);
      doc.text(`Description: ${invoice.description}`);
      doc.text(
        `Amount: ${invoice.currency} ${invoice.amount.toFixed(2)}`
      );
      doc.text(`Status: ${invoice.status}`);
      doc.text(
        `Due Date: ${new Date(invoice.dueDate).toLocaleDateString()}`
      );
      doc.text(
        `Payment Date: ${
          invoice.paidAt
            ? new Date(invoice.paidAt).toLocaleDateString()
            : "Not available"
        }`
      );

      doc.moveDown(2);

      // Client details
      doc.font("Helvetica-Bold").text("Billed To");
      doc.moveDown(0.8);

      doc.font("Helvetica");
      doc.text(`Client: ${invoice.client.name}`);
      doc.text(`Email: ${invoice.client.email}`);

      doc.moveDown(3);

      doc
        .fontSize(10)
        .text("Thank you for your payment.", { align: "center" });

      doc.end();

      stream.on("finish", () => {
        resolve({ filePath, fileName });
      });

      stream.on("error", reject);
    } catch (error) {
      reject(error);
    }
  });
};

module.exports = generateReceipt;
