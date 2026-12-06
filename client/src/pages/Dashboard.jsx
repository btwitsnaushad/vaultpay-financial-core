






import { useCallback, useEffect, useState } from "react";
import {
  FileText,
  CheckCircle2,
  Clock,
  Wallet,
  Menu,
  X,
  AlertCircle,
  Plus,
} from "lucide-react";

import Sidebar from "../components/Sidebar";
import { StatCard } from "../components/StatCard";
import InvoiceForm from "../components/InvoiceForm";
import InvoiceTable from "../components/InvoiceTable";
import ClientDirectory from "../components/ClientDirectory";
import InvoiceDetails from "../components/InvoiceDetails";

// Format an amount using its invoice currency.
const formatCurrency = (amount, currency = "USD") => {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
    }).format(Number(amount) || 0);
  } catch {
    return `${currency} ${Number(amount) || 0}`;
  }
};

// Calculate totals separately for each currency.
const getCurrencyTotals = (invoices, filter) => {
  return invoices
    .filter(filter)
    .reduce((totals, invoice) => {
      const currency = invoice.currency || "USD";
      const amount = Number(invoice.amount) || 0;

      totals[currency] = (totals[currency] || 0) + amount;

      return totals;
    }, {});
};

// Display totals without combining different currencies.
const displayCurrencyTotals = (totals) => {
  const entries = Object.entries(totals);

  if (entries.length === 0) {
    return formatCurrency(0);
  }

  return entries
    .map(([currency, amount]) => formatCurrency(amount, currency))
    .join(" · ");
};

// Get a readable error message from API responses.
const getErrorMessage = (error, fallback) => {
  return error.response?.data?.message || fallback;
};

// Admin and client dashboard.
function Dashboard({ user, onLogout, api }) {
  const [invoices, setInvoices] = useState([]);
  const [clients, setClients] = useState([]);

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [payingInvoiceId, setPayingInvoiceId] = useState(null);
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState(null);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  const [form, setForm] = useState({
    clientId: "",
    description: "",
    amount: "",
    currency: "USD",
    dueDate: "",
  });

  const isAdmin = user?.role === "admin";

  // Load invoices and clients from the backend.
  const loadData = useCallback(async () => {
    try {
      const invoiceResponse = await api.get("/invoices");

      setInvoices(invoiceResponse.data.invoices || []);

      if (isAdmin) {
        const clientResponse = await api.get("/users");

        setClients(clientResponse.data.clients || []);
      } else {
        setClients([]);
      }
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to load dashboard data.")
      );
    } finally {
      setLoading(false);
    }
  }, [api, isAdmin]);

  // Load dashboard data when the component mounts.
  useEffect(() => {
    // This asynchronous data-loading call is intentional.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, [loadData]);

  // Handle changes in the invoice creation form.
  const handleFormChange = (e) => {
    const { name, value } = e.target;

    setForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));
  };

  // Create an invoice. This action is available only to admins.
  const createInvoice = async (e) => {
    e.preventDefault();

    if (creating) return;

    setCreating(true);
    setError("");
    setNotice("");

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
        getErrorMessage(err, "Unable to create invoice.")
      );
    } finally {
      setCreating(false);
    }
  };

  // Start Stripe Checkout. This action is available to clients.
  const payInvoice = async (invoiceId) => {
    if (payingInvoiceId) return;

    setPayingInvoiceId(invoiceId);
    setError("");
    setNotice("");

    try {
      const response = await api.post(
        `/invoices/${invoiceId}/checkout`
      );

      if (response.data.checkoutUrl) {
        window.location.assign(response.data.checkoutUrl);
        return;
      }

      setError("Payment checkout link was not received.");
      setPayingInvoiceId(null);
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to start payment.")
      );

      setPayingInvoiceId(null);
    }
  };

  // Download a paid invoice receipt as a PDF.
  const downloadReceipt = async (invoice) => {
    if (downloadingInvoiceId) return;

    setDownloadingInvoiceId(invoice._id);
    setError("");

    try {
      const response = await api.get(
        `/invoices/${invoice._id}/receipt`,
        {
          responseType: "blob",
        }
      );

      const pdfBlob = new Blob([response.data], {
        type: "application/pdf",
      });

      const downloadUrl = window.URL.createObjectURL(pdfBlob);
      const link = document.createElement("a");

      link.href = downloadUrl;
      link.download = `${invoice.invoiceNumber || "invoice"}-receipt.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(downloadUrl);

      setNotice("Receipt downloaded successfully.");
    } catch (err) {
      let message = "Unable to download the receipt.";

      if (err.response?.data instanceof Blob) {
        try {
          const errorText = await err.response.data.text();
          const errorData = JSON.parse(errorText);

          message = errorData.message || message;
        } catch {
          // Keep the default error message.
        }
      } else {
        message = getErrorMessage(err, message);
      }

      setError(message);
    } finally {
      setDownloadingInvoiceId(null);
    }
  };

  // Search invoices by number, description, or client name.
  const filteredInvoices = invoices.filter((invoice) => {
    const query = search.trim().toLowerCase();

    if (!query) return true;

    return (
      invoice.invoiceNumber?.toLowerCase().includes(query) ||
      invoice.description?.toLowerCase().includes(query) ||
      invoice.client?.name?.toLowerCase().includes(query) ||
      invoice.client?.email?.toLowerCase().includes(query) ||
      invoice.status?.toLowerCase().includes(query)
    );
  });

  // Calculate paid and outstanding amounts by currency.
  const paidTotals = getCurrencyTotals(
    invoices,
    (invoice) => invoice.status === "Paid"
  );

  const outstandingTotals = getCurrencyTotals(
    invoices,
    (invoice) => invoice.status !== "Paid"
  );

  const paidTotalText = displayCurrencyTotals(paidTotals);
  const outstandingTotalText = displayCurrencyTotals(outstandingTotals);

  // Format invoice dates safely.
  const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "—";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Clear dashboard messages.
  const clearMessages = () => {
    setError("");
    setNotice("");
  };

  return (
    <div className="dashboard-layout">
      <Sidebar
        isAdmin={isAdmin}
        mobileMenu={mobileMenu}
        setMobileMenu={setMobileMenu}
        onLogout={onLogout}
      />

      <main className="main-content">
        {/* Top navigation */}
        <header className="topbar">
          <button
            type="button"
            className="mobile-menu-button"
            onClick={() => setMobileMenu(true)}
            aria-label="Open navigation menu"
          >
            <Menu />
          </button>

          <div className="breadcrumb">
            Workspace <span>/</span> <strong>Overview</strong>
          </div>

          <div className="topbar-user">
            <div className="user-avatar">
              {user?.name?.charAt(0)?.toUpperCase() || "U"}
            </div>

            <div>
              <strong>{user?.name || "User"}</strong>
              <small>
                {isAdmin ? "Administrator" : "Client account"}
              </small>
            </div>
          </div>
        </header>

        <div className="page-content">
          {/* Page heading */}
          <div className="page-heading">
            <div>
              <span className="eyebrow">FINANCIAL OVERVIEW</span>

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
                onClick={() => {
                  clearMessages();
                  setShowCreate((current) => !current);
                }}
              >
                <Plus size={18} />
                Create invoice
              </button>
            )}
          </div>

          {/* Error message */}
          {error && (
            <div className="error-message page-alert" role="alert">
              <AlertCircle size={18} />
              <span>{error}</span>

              <button
                type="button"
                className="icon-button"
                onClick={() => setError("")}
                aria-label="Dismiss error"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* Success message */}
          {notice && (
            <div className="success-message page-alert" role="status">
              <CheckCircle2 size={18} />
              <span>{notice}</span>

              <button
                type="button"
                className="icon-button"
                onClick={() => setNotice("")}
                aria-label="Dismiss notification"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* Dashboard statistics */}
          <section className="stats-grid">
            <StatCard
              icon={<FileText />}
              label="Total invoices"
              value={loading ? "—" : invoices.length}
              detail="Invoices in your workspace"
            />

            <StatCard
              icon={<CheckCircle2 />}
              label="Paid amount"
              value={loading ? "—" : paidTotalText}
              detail="Successfully paid invoices"
            />

            <StatCard
              icon={<Clock />}
              label="Outstanding"
              value={loading ? "—" : outstandingTotalText}
              detail="Awaiting payment"
            />

            <StatCard
              icon={<Wallet />}
              label={isAdmin ? "Clients" : "Account type"}
              value={
                loading
                  ? "—"
                  : isAdmin
                    ? clients.length
                    : "Client"
              }
              detail={
                isAdmin
                  ? "Registered client accounts"
                  : "Your VaultPay account"
              }
            />
          </section>

          {/* Create invoice form */}
          {showCreate && isAdmin && (
            <InvoiceForm
              clients={clients}
              form={form}
              onChange={handleFormChange}
              onSubmit={createInvoice}
              creating={creating}
              onClose={() => setShowCreate(false)}
            />
          )}

          {/* Invoice list */}
          <InvoiceTable
            invoices={filteredInvoices}
            isAdmin={isAdmin}
            loading={loading}
            search={search}
            onSearchChange={setSearch}
            onView={setSelectedInvoice}
            onPay={payInvoice}
            onDownload={downloadReceipt}
            payingInvoiceId={payingInvoiceId}
            downloadingInvoiceId={downloadingInvoiceId}
            formatCurrency={formatCurrency}
            formatDate={formatDate}
          />

          {/* Registered clients - Admin only */}
          {isAdmin && (
            <ClientDirectory
              clients={clients}
              loading={loading}
            />
          )}

          <footer className="dashboard-footer">
            VaultPay Financial Core
            <span>Secure financial operations</span>
          </footer>
        </div>
      </main>

      {/* Invoice details dialog */}
      <InvoiceDetails
        invoice={selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
        onDownload={downloadReceipt}
        downloading={
          selectedInvoice
            ? downloadingInvoiceId === selectedInvoice._id
            : false
        }
        formatCurrency={formatCurrency}
        formatDate={formatDate}
      />
    </div>
  );
}

export default Dashboard;




