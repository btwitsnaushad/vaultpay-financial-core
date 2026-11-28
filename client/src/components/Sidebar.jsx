
import {
  LayoutDashboard,
  FileText,
  Users,
  LogOut,
  ShieldCheck,
  X,
} from "lucide-react";

function Sidebar({
  isAdmin,
  mobileMenu,
  setMobileMenu,
  onLogout,
}) {
  return (
    <>
      <aside
        className={`sidebar ${
          mobileMenu ? "sidebar-open" : ""
        }`}
      >
        <div className="sidebar-brand">
          <div className="brand-icon">
            <ShieldCheck size={22} />
          </div>

          <span>
            VaultPay
            <small>FINANCIAL CORE</small>
          </span>

          <button
            type="button"
            className="mobile-close"
            onClick={() => setMobileMenu(false)}
          >
            <X />
          </button>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="sidebar-nav">
          <a className="nav-link active" href="/dashboard">
            <LayoutDashboard size={19} />
            Overview
          </a>

          <a className="nav-link" href="#invoices">
            <FileText size={19} />
            Invoices
          </a>

          {isAdmin && (
            <a className="nav-link" href="#clients">
              <Users size={19} />
              Clients
            </a>
          )}
        </nav>

        <div className="sidebar-bottom">
          <div className="secure-note">
            <ShieldCheck size={18} />

            <span>
              Secure workspace
              <small>Protected session</small>
            </span>
          </div>

          <button
            type="button"
            className="logout-button"
            onClick={onLogout}
          >
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </aside>

      {mobileMenu && (
        <div
          className="sidebar-overlay"
          onClick={() => setMobileMenu(false)}
        />
      )}
    </>
  );
}

export default Sidebar;
