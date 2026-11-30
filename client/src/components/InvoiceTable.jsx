
import {
  FileText,
  Search,
  Eye,
  Download,
  ArrowUpRight,
  LoaderCircle,
} from "lucide-react";

function InvoiceTable({
  invoices,
  isAdmin,
  loading,
  search,
  onSearchChange,
  onView,
  onPay,
  onDownload,
  payingInvoiceId,
  downloadingInvoiceId,
  formatCurrency,
  formatDate,
}) {
  return (
    <section className="content-card" id="invoices">
      <div className="card-heading">
        <div>
          <span className="eyebrow">BILLING RECORDS</span>
          <h2>{isAdmin ? "All invoices" : "Your invoices"}</h2>
        </div>

        <div className="search-box">
          <Search size={17} />

          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search invoices..."
            aria-label="Search invoices"
          />
        </div>
      </div>

      {loading ? (
        <div className="empty-state">
          <LoaderCircle className="loading-icon" size={25} />
          <span>Loading invoices...</span>
        </div>
      ) : invoices.length === 0 ? (
        <div className="empty-state">
          <FileText size={32} />
          <strong>No invoices found</strong>
          <span>
            {search
              ? "Try another search term."
              : "Invoice records will appear here."}
          </span>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Invoice</th>
                {isAdmin && <th>Client</th>}
                <th>Description</th>
                <th>Due date</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Details</th>
                {!isAdmin && <th>Action</th>}
              </tr>
            </thead>

            <tbody>
              {invoices.map((invoice) => (
                <tr key={invoice._id}>
                  <td>
                    <strong className="invoice-number">
                      {invoice.invoiceNumber}
                    </strong>
                  </td>

                  {isAdmin && (
                    <td>
                      <div className="client-cell">
                        {invoice.client?.name || "Client"}
                        <small>{invoice.client?.email || ""}</small>
                      </div>
                    </td>
                  )}

                  <td>{invoice.description}</td>

                  <td>{formatDate(invoice.dueDate)}</td>

                  <td className="amount-cell">
                    {formatCurrency(invoice.amount, invoice.currency)}
                  </td>

                  <td>
                    <span
                      className={`status-badge ${
                        invoice.status?.toLowerCase() || "pending"
                      }`}
                    >
                      {invoice.status || "Pending"}
                    </span>
                  </td>

                  <td>
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => onView(invoice)}
                    >
                      <Eye size={15} />
                      View
                    </button>
                  </td>

                  {!isAdmin && (
                    <td>
                      {invoice.status === "Paid" ? (
                        <button
                          type="button"
                          className="secondary-button"
                          disabled={downloadingInvoiceId !== null}
                          onClick={() => onDownload(invoice)}
                        >
                          {downloadingInvoiceId === invoice._id ? (
                            <LoaderCircle size={15} />
                          ) : (
                            <Download size={15} />
                          )}
                          Receipt
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="pay-button"
                          disabled={payingInvoiceId !== null}
                          onClick={() => onPay(invoice._id)}
                        >
                          {payingInvoiceId === invoice._id ? (
                            <>
                              Redirecting...
                              <LoaderCircle size={15} />
                            </>
                          ) : (
                            <>
                              Pay now
                              <ArrowUpRight size={15} />
                            </>
                          )}
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default InvoiceTable;
