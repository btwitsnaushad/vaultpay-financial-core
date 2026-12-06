
const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");

const generateReceipt = (invoice) => {
  return new Promise((resolve, reject) => {
    try {
      const receiptsFolder = path.join(__dirname, "receipts");
      const logoPath = path.join(__dirname, "assets", "nexus-logo.png");

      if (!fs.existsSync(receiptsFolder)) {
        fs.mkdirSync(receiptsFolder, { recursive: true });
      }

      if (!fs.existsSync(logoPath)) {
        throw new Error("Nexus company logo was not found.");
      }

      const fileName = `receipt-${invoice.invoiceNumber}.pdf`;
      const filePath = path.join(receiptsFolder, fileName);

      const doc = new PDFDocument({
        size: "A4",
        margins: { top: 45, bottom: 45, left: 50, right: 50 },
      });

      const stream = fs.createWriteStream(filePath);

      stream.on("error", reject);
      doc.on("error", reject);

      doc.pipe(stream);

      const navy = "#10243D";
      const gold = "#C69A3A";
      const muted = "#64748B";
      const light = "#F3F6FA";
      const green = "#168653";
      const left = 50;
      const right = 545;

      const formatDate = (date) => {
        if (!date) return "Not available";

        return new Date(date).toLocaleDateString("en-US", {
          month: "short",
          day: "2-digit",
          year: "numeric",
        });
      };

      const addDetailRow = (label, value, y) => {
        doc
          .font("Helvetica")
          .fontSize(10)
          .fillColor(muted)
          .text(label, left + 15, y, { width: 125 });

        doc
          .font("Helvetica")
          .fontSize(10)
          .fillColor(navy)
          .text(String(value || "Not available"), left + 145, y, {
            width: 330,
          });
      };

      // Company branding and receipt heading
      doc.image(logoPath, left, 38, {
        width: 175,
      });

      doc
        .font("Helvetica-Bold")
        .fontSize(19)
        .fillColor(navy)
        .text("PAYMENT RECEIPT", 300, 48, {
          width: 245,
          align: "right",
        });

      doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor(muted)
        .text("OFFICIAL PAYMENT CONFIRMATION", 300, 75, {
          width: 245,
          align: "right",
          characterSpacing: 0.8,
        });

      doc
        .moveTo(left, 125)
        .lineTo(right, 125)
        .lineWidth(1)
        .strokeColor("#DCE3EB")
        .stroke();

      // Receipt information
      doc
        .font("Helvetica-Bold")
        .fontSize(12)
        .fillColor(navy)
        .text("Receipt Information", left, 151);

      // Paid status badge
      doc
        .roundedRect(468, 145, 77, 25, 5)
        .fill("#E7F5ED");

      doc
        .font("Helvetica-Bold")
        .fontSize(10)
        .fillColor(green)
        .text("PAID", 468, 153, {
          width: 77,
          align: "center",
        });

      // Invoice information card
      doc
        .roundedRect(left, 184, 495, 143, 7)
        .fill(light);

      addDetailRow("Invoice Number", invoice.invoiceNumber, 201);
      addDetailRow("Description", invoice.description, 229);
      addDetailRow("Due Date", formatDate(invoice.dueDate), 257);
      addDetailRow("Payment Date", formatDate(invoice.paidAt), 285);

      // Amount paid section
      doc
        .roundedRect(left, 350, 495, 91, 7)
        .fill(navy);

      doc
        .font("Helvetica")
        .fontSize(10)
        .fillColor("#D8E1EC")
        .text("TOTAL AMOUNT PAID", left + 20, 370);

      doc
        .font("Helvetica-Bold")
        .fontSize(25)
        .fillColor("#FFFFFF")
        .text(
          `${invoice.currency} ${Number(invoice.amount).toFixed(2)}`,
          left + 20,
          390
        );

      doc
        .font("Helvetica")
        .fontSize(9)
        .fillColor("#E2E8F0")
        .text("Payment status: Successfully paid", 325, 391, {
          width: 150,
          align: "right",
        });

      // Client billing information
      doc
        .font("Helvetica-Bold")
        .fontSize(12)
        .fillColor(navy)
        .text("Billed To", left, 475);

      doc
        .roundedRect(left, 502, 495, 91, 7)
        .fill(light);

      doc
        .font("Helvetica-Bold")
        .fontSize(11)
        .fillColor(navy)
        .text(invoice.client.name, left + 18, 522);

      doc
        .font("Helvetica")
        .fontSize(9)
        .fillColor(muted)
        .text(invoice.client.email, left + 18, 544);

      // Footer
      doc
        .moveTo(left, 690)
        .lineTo(right, 690)
        .lineWidth(1)
        .strokeColor("#DCE3EB")
        .stroke();

      doc
        .font("Helvetica-Bold")
        .fontSize(11)
        .fillColor(navy)
        .text("Thank you for your payment.", left, 710, {
          width: 495,
          align: "center",
        });

      doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor(muted)
        .text(
          "This receipt was generated electronically by Nexus Corporate Services.",
          left,
          730,
          {
            width: 495,
            align: "center",
          }
        );

      doc
        .fontSize(8)
        .fillColor(gold)
        .text("NEXUS CORPORATE SERVICES", left, 752, {
          width: 495,
          align: "center",
          characterSpacing: 1,
        });

      stream.on("finish", () => {
        resolve({ filePath, fileName });
      });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

module.exports = generateReceipt;
