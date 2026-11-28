
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  CreditCard,
  FileText,
  AlertCircle,
} from "lucide-react";

// Login and registration page
function AuthPage({ onLogin, register = false, api }) {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const update = (e) => {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  };

  const submit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
      if (register) {
        await api.post("/auth/register", form);
      }

      const response = await api.post("/auth/login", {
        email: form.email,
        password: form.password,
      });

      onLogin(response.data);
      navigate("/dashboard");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to connect to the server."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-layout">
      <section className="auth-brand">
        <div className="brand-logo">
          <ShieldCheck size={25} />
          VaultPay
        </div>

        <div className="brand-content">
          <span className="eyebrow">
            NEXUS CORPORATE SERVICES
          </span>

          <h1>Financial management, made simpler.</h1>

          <p>
            Manage invoices, track payments and keep your
            business finances organised in one secure place.
          </p>

          <div className="brand-feature">
            <ShieldCheck size={19} />
            Secure account access
          </div>

          <div className="brand-feature">
            <CreditCard size={19} />
            Reliable online payments
          </div>

          <div className="brand-feature">
            <FileText size={19} />
            Clear invoice management
          </div>
        </div>

        <p className="brand-footer">
          © 2026 VaultPay Financial Core
        </p>
      </section>

      <section className="auth-panel">
        <div className="auth-form-wrap">
          <div className="mobile-brand">
            <ShieldCheck />
            VaultPay
          </div>

          <span className="eyebrow">
            {register ? "CREATE YOUR ACCOUNT" : "WELCOME BACK"}
          </span>

          <h2>
            {register
              ? "Create an account"
              : "Sign in to VaultPay"}
          </h2>

          <p className="muted">
            {register
              ? "Register as a client to access your invoices."
              : "Enter your account details to continue."}
          </p>

          <form onSubmit={submit} className="auth-form">
            {register && (
              <label>
                Full name
                <input
                  name="name"
                  value={form.name}
                  onChange={update}
                  placeholder="Your full name"
                  required
                />
              </label>
            )}

            <label>
              Email address
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={update}
                placeholder="name@example.com"
                required
              />
            </label>

            <label>
              Password
              <input
                name="password"
                type="password"
                value={form.password}
                onChange={update}
                placeholder="Enter your password"
                required
              />
            </label>

            {error && (
              <div className="error-message">
                <AlertCircle size={17} />
                {error}
              </div>
            )}

            <button
              type="submit"
              className="primary-button full-button"
              disabled={loading}
            >
              {loading
                ? "Please wait..."
                : register
                  ? "Create account"
                  : "Sign in"}
            </button>
          </form>

          <p className="auth-switch">
            {register
              ? "Already have an account?"
              : "New client?"}{" "}

            <button
              type="button"
              onClick={() =>
                navigate(register ? "/login" : "/register")
              }
            >
              {register ? "Sign in" : "Create account"}
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}

export default AuthPage;
