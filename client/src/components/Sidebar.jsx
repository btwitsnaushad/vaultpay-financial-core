
import { useEffect, useState } from "react";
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
  const [activeSection, setActiveSection] = useState(() => {
    return window.location.hash || "#overview";
  });

  // Keep the active item in sync with browser navigation.
  useEffect(() => {
    const updateActiveSection = () => {
      setActiveSection(window.location.hash || "#overview");
    };

    window.addEventListener("hashchange", updateActiveSection);

    return () => {
      window.removeEventListener("hashchange", updateActiveSection);
    };
  }, []);

  const handleNavigation = (section) => {
    setActiveSection(section);
    setMobileMenu(false);
  };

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
            aria-label="Close navigation menu"
          >
            <X />
          </button>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="sidebar-nav">
          <a
            className={`nav-link ${
              activeSection === "#overview" ? "active" : ""
            }`}
            href="/dashboard"
            onClick={() => handleNavigation("#overview")}
          >
            <LayoutDashboard size={19} />
            Overview
          </a>

          <a
            className={`nav-link ${
              activeSection === "#invoices" ? "active" : ""
            }`}
            href="#invoices"
            onClick={() => handleNavigation("#invoices")}
          >
            <FileText size={19} />
            Invoices
          </a>

          {isAdmin && (
            <a
              className={`nav-link ${
                activeSection === "#clients" ? "active" : ""
              }`}
              href="#clients"
              onClick={() => handleNavigation("#clients")}
            >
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
