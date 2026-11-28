import { useCallback, useEffect, useState } from "react";
import {
  FileText,
  Users,
  Plus,
  Search,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  Wallet,
  Menu,
  X,
} from "lucide-react";
import Sidebar from "../components/Sidebar";
import { StatCard } from "../components/StatCard";

// Admin and client dashboard
function Dashboard({ user, onLogout, api }) {
  const [invoices, setInvoices] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  const [form, setForm] = useState({
    clientId: "",
    description: "",
    amount: "",
    currency: "USD",
    dueDate: "",
  });

  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState("");

  const isAdmin = user.role === "admin";

  // Load invoices and client list
  const loadData = useCallback(async () => {
    try {
      const invoiceResponse = await api.get("/invoices");

      setInvoices(invoiceResponse.data.invoices || []);

      if (isAdmin) {
        const clientResponse = await api.get("/users");

        setClients(clientResponse.data.clients || []);
      }

      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load dashboard data."
      );
    } finally {
      setLoading(false);
    }
  }, [isAdmin, api]);
useEffect(() => {
  // Load dashboard data when the component is ready.
  // This effect synchronizes the UI with the backend api.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  loadData();
}, [loadData]);


  // Create invoice (Admin only)
  const createInvoice = async (e) => {
    e.preventDefault();

    setCreating(true);
    setNotice("");
    setError("");

    try {
      await api.post("/invoices", {
        ...form,
        amount: Number(form.amount),
      });

      setNotice("Invoice created successfully.");

      setForm({
        clientId: "",
        description: "",
        amount: "",
        currency: "USD",
        dueDate: "",
      });

      setShowCreate(false);

      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to create invoice."
      );
    } finally {
      setCreating(false);
    }
  };

  // Start Stripe Checkout (Client only)
  const payInvoice = async (invoiceId) => {
    try {
      setError("");

      const response = await api.post(
        `/invoices/${invoiceId}/checkout`
      );

      if (response.data.checkoutUrl) {
        window.location.assign(response.data.checkoutUrl);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to start payment."
      );
    }
  };

  // Search invoices
  const filteredInvoices = invoices.filter((invoice) => {
    const query = search.toLowerCase();

    return (
      invoice.invoiceNumber?.toLowerCase().includes(query) ||
      invoice.description?.toLowerCase().includes(query) ||
      invoice.client?.name?.toLowerCase().includes(query)
    );
  });

  // Calculate payment totals
  const paidTotal = invoices
    .filter((invoice) => invoice.status === "Paid")
    .reduce((sum, invoice) => sum + invoice.amount, 0);

  const pendingTotal = invoices
    .filter((invoice) => invoice.status !== "Paid")
    .reduce((sum, invoice) => sum + invoice.amount, 0);

  const currency = (amount, code = "USD") =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
    }).format(amount || 0);

  return (
    <div className="dashboard-layout">
      <Sidebar
        isAdmin={isAdmin}
        mobileMenu={mobileMenu}
        setMobileMenu={setMobileMenu}
        onLogout={onLogout}
      />

      <main className="main-content">
        <header className="topbar">
          <button
            type="button"
            className="mobile-menu-button"
            onClick={() => setMobileMenu(true)}
          >
            <Menu />
          </button>

          <div className="breadcrumb">
            Workspace <span>/</span> <strong>Overview</strong>
          </div>

          <div className="topbar-user">
            <div className="user-avatar">
              {user.name?.charAt(0)?.toUpperCase()}
            </div>

            <div>
              <strong>{user.name}</strong>
              <small>
                {isAdmin ? "Administrator" : "Client account"}
              </small>
            </div>
          </div>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div>
              <span className="eyebrow">
                FINANCIAL OVERVIEW
              </span>

              <h1>
                {isAdmin ? "Admin Dashboard" : "My Billing"}
              </h1>

              <p>
                {isAdmin
                  ? "Manage client invoices and monitor payment activity."
                  : "View your invoices and manage outstanding payments."}
              </p>
            </div>

            {isAdmin && (
              <button
                type="button"
                className="primary-button"
                onClick={() => setShowCreate(!showCreate)}
              >
                <Plus size={18} />
                Create invoice
              </button>
            )}
          </div>

          {error && (
            <div className="error-message page-alert">
              <AlertCircle size={18} />
              {error}
            </div>
          )}

          {notice && (
            <div className="success-message page-alert">
              <CheckCircle2 size={18} />
              {notice}
            </div>
          )}

          <section className="stats-grid">
            <StatCard
              icon={<FileText />}
              label="Total invoices"
              value={invoices.length}
              detail="Invoices in your workspace"
            />

            <StatCard
              icon={<CheckCircle2 />}
              label="Paid amount"
              value={currency(paidTotal)}
              detail="Successfully paid invoices"
            />

            <StatCard
              icon={<Clock />}
              label="Outstanding"
              value={currency(pendingTotal)}
              detail="Awaiting payment"
            />

            <StatCard
              icon={<Wallet />}
              label="Clients"
              value={isAdmin ? clients.length : "—"}
              detail={
                isAdmin
                  ? "Registered client accounts"
                  : "Your billing account"
              }
            />
          </section>

          {showCreate && isAdmin && (
           <section className="content-card create-card">
              <div className="card-heading">
                <div>
                  <span className="eyebrow">
                    NEW BILLING RECORD
                  </span>
                  <h2>Create an invoice</h2>
                </div>

                <button
                  type="button"
                  className="icon-button"
                  onClick={() => setShowCreate(false)}
                >
                  <X />
                </button>
              </div>

              <form
                className="invoice-form"
                onSubmit={createInvoice}
              >
                <label>
                  Choose client

                  <select
                    value={form.clientId}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        clientId: e.target.value,
                      })
                    }
                    required
                  >
                    <option value="">Select a client</option>

                    {clients.map((client) => (
                      <option
                        key={client._id}
                        value={client._id}
                      >
                        {client.name} — {client.email}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Invoice description

                  <input
                    value={form.description}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        description: e.target.value,
                      })
                    }
                    placeholder="Enter invoice description"
                    required
                  />
                </label>

                <label>
                  Amount

                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.amount}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        amount: e.target.value,
                      })
                    }
                    placeholder="0.00"
                    required
                  />
                </label>

                <label>
                  Currency

                  <select
                    value={form.currency}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        currency: e.target.value,
                      })
                    }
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
                    type="date"
                    value={form.dueDate}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        dueDate: e.target.value,
                      })
                    }
                    required
                  />
                </label>

                <div className="form-actions">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => setShowCreate(false)}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="primary-button"
                    disabled={creating}
                  >
                    {creating ? "Creating..." : "Create invoice"}
                  </button>
                </div>
              </form>
            </section>
          )}

          <section className="content-card" id="invoices">
            <div className="card-heading">
              <div>
                <span className="eyebrow">
                  BILLING RECORDS
                </span>

                <h2>
                  {isAdmin ? "All invoices" : "Your invoices"}
                </h2>
              </div>

              <div className="search-box">
                <Search size={17} />

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search invoices..."
                />
              </div>
            </div>

            {loading ? (
              <div className="empty-state">
                Loading invoices...
              </div>
            ) : filteredInvoices.length === 0 ? (
              <div className="empty-state">
                <FileText size={32} />
                <strong>No invoices found</strong>
                <span>
                  Your invoice records will appear here.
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
                      {!isAdmin && <th>Action</th>}
                    </tr>
                  </thead>

                  <tbody>
                    {filteredInvoices.map((invoice) => (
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
                              <small>
                                {invoice.client?.email}
                              </small>
                            </div>
                          </td>
                        )}

                        <td>{invoice.description}</td>

                        <td>
                          {new Date(
                            invoice.dueDate
                          ).toLocaleDateString()}
                        </td>

                        <td className="amount-cell">
                          {currency(
                            invoice.amount,
                            invoice.currency
                          )}
                        </td>

                        <td>
                          <span
                            className={`status-badge ${invoice.status?.toLowerCase()}`}
                          >
                            {invoice.status}
                          </span>
                        </td>

                        {!isAdmin && (
                          <td>
                            {invoice.status !== "Paid" ? (
                              <button
                                type="button"
                                className="pay-button"
                                onClick={() =>
                                  payInvoice(invoice._id)
                                }
                              >
                                Pay now
                                <ArrowUpRight size={15} />
                              </button>
                            ) : (
                              <span className="paid-label">
                                <CheckCircle2 size={15} />
                                Paid
                              </span>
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

{/* Registered Clients — Admin only */}
{isAdmin && (
  <section className="content-card" id="clients">
    <div className="card-heading">
      <div>
        <span className="eyebrow">CLIENT DIRECTORY</span>
        <h2>Registered Clients</h2>
      </div>

      <span className="client-count">
        {clients.length} Clients
      </span>
    </div>

    {clients.length === 0 ? (
      <div className="empty-state">
        <Users size={32} />
        <strong>No clients registered</strong>
      </div>
    ) : (
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Client Name</th>
              <th>Email Address</th>
              <th>Account Type</th>
            </tr>
          </thead>

          <tbody>
            {clients.map((client) => (
              <tr key={client._id}>
                <td><strong>{client.name}</strong></td>
                <td>{client.email}</td>
                <td>
                  <span className="status-badge paid">Client</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </section>
)}

          <footer className="dashboard-footer">
            VaultPay Financial Core
            <span>Secure financial operations</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default Dashboard;
