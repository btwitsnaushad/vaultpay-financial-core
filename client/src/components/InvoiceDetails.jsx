
import {
  X,
  FileText,
  Download,
  LoaderCircle,
} from "lucide-react";

function InvoiceDetails({
  invoice,
  onClose,
  onDownload,
  downloading,
  formatCurrency,
  formatDate,
}) {
  if (!invoice) return null;

  const isPaid = invoice.status === "Paid";

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className="modal-overlay"
      onClick={handleBackdropClick}
    >
      <div
        className="modal-card invoice-details-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="invoice-details-title"
      >
        <div className="modal-header">
          <div>
            <span className="eyebrow">INVOICE INFORMATION</span>
            <h2 id="invoice-details-title">Invoice Details</h2>
          </div>

          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Close invoice details"
          >
            <X size={20} />
          </button>
        </div>

        <div className="invoice-details-content">
          <div className="invoice-detail-number">
            <FileText size={22} />

            <div>
              <small>Invoice Number</small>
              <strong>{invoice.invoiceNumber || "—"}</strong>
            </div>
          </div>

          <div className="invoice-detail-grid">
            <div>
              <small>Client</small>
              <strong>{invoice.client?.name || "Your account"}</strong>
            </div>

            <div>
              <small>Email Address</small>
              <strong>{invoice.client?.email || "—"}</strong>
            </div>

            <div>
              <small>Description</small>
              <strong>{invoice.description || "—"}</strong>
            </div>

            <div>
              <small>Invoice Amount</small>
              <strong>
                {formatCurrency(invoice.amount, invoice.currency)}
              </strong>
            </div>

            <div>
              <small>Due Date</small>
              <strong>{formatDate(invoice.dueDate)}</strong>
            </div>

            <div>
              <small>Payment Date</small>
              <strong>
                {invoice.paidAt
                  ? formatDate(invoice.paidAt)
                  : "Not paid"}
              </strong>
            </div>
          </div>

          <div className="invoice-detail-status">
            <small>Payment Status</small>

            <span
              className={`status-badge ${
                invoice.status?.toLowerCase() || "pending"
              }`}
            >
              {invoice.status || "Pending"}
            </span>
          </div>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="secondary-button"
            onClick={onClose}
          >
            Close
          </button>

          {isPaid && (
            <button
              type="button"
              className="primary-button"
              onClick={() => onDownload(invoice)}
              disabled={downloading}
            >
              {downloading ? (
                <LoaderCircle size={16} className="loading-icon" />
              ) : (
                <Download size={16} />
              )}

              {downloading ? "Downloading..." : "Download Receipt"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default InvoiceDetails;
