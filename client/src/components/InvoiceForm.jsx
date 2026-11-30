
import { LoaderCircle, X } from "lucide-react";

function InvoiceForm({
  clients,
  form,
  onChange,
  onSubmit,
  creating,
  onClose,
}) {
  return (
    <section className="content-card create-card">
      <div className="card-heading">
        <div>
          <span className="eyebrow">NEW BILLING RECORD</span>
          <h2>Create an invoice</h2>
        </div>

        <button
          type="button"
          className="icon-button"
          onClick={onClose}
          aria-label="Close invoice form"
        >
          <X />
        </button>
      </div>

      <form className="invoice-form" onSubmit={onSubmit}>
        <label>
          Choose client
          <select
            name="clientId"
            value={form.clientId}
            onChange={onChange}
            required
          >
            <option value="">Select a client</option>

            {clients.map((client) => (
              <option key={client._id} value={client._id}>
                {client.name} — {client.email}
              </option>
            ))}
          </select>
        </label>

        <label>
          Invoice description
          <input
            name="description"
            value={form.description}
            onChange={onChange}
            placeholder="Enter invoice description"
            required
          />
        </label>

        <label>
          Amount
          <input
            name="amount"
            type="number"
            min="0.01"
            step="0.01"
            value={form.amount}
            onChange={onChange}
            placeholder="0.00"
            required
          />
        </label>

        <label>
          Currency
          <select
            name="currency"
            value={form.currency}
            onChange={onChange}
            required
          >
            <option value="USD">USD — US Dollar</option>
            <option value="INR">INR — Indian Rupee</option>
            <option value="EUR">EUR — Euro</option>
            <option value="GBP">GBP — British Pound</option>
          </select>
        </label>

        <label>
          Due date
          <input
            name="dueDate"
            type="date"
            min={new Date().toISOString().split("T")[0]}
            value={form.dueDate}
            onChange={onChange}
            required
          />
        </label>

        <div className="form-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={onClose}
            disabled={creating}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="primary-button"
            disabled={creating}
          >
            {creating ? (
              <>
                <LoaderCircle size={17} />
                Creating...
              </>
            ) : (
              "Create invoice"
            )}
          </button>
        </div>
      </form>
    </section>
  );
}

export default InvoiceForm;
