
import { useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";
import axios from "axios";

import AuthPage from "./pages/AuthPage";
import Dashboard from "./pages/Dashboard";
import PaymentResult from "./pages/PaymentResult";

import "./App.css";

// API connection
const API = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    "http://localhost:5000/api",
});

// Add JWT token to protected requests
API.interceptors.request.use((config) => {
  const token = localStorage.getItem("vaultpay_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Show this page when a user tries to access a restricted route
function ForbiddenPage() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        padding: "24px",
        background: "#10111b",
        color: "#ffffff",
        textAlign: "center",
      }}
    >
      <h1
        style={{
          margin: 0,
          color: "#8065f5",
          fontSize: "76px",
          fontWeight: 800,
        }}
      >
        403
      </h1>

      <h2 style={{ margin: "12px 0" }}>
        Access Forbidden
      </h2>

      <p
        style={{
          maxWidth: "420px",
          color: "#a1a1b5",
          lineHeight: 1.7,
        }}
      >
        You do not have permission to access this page.
        Please contact your administrator if you need access.
      </p>

      <a
        href="/dashboard"
        style={{
          marginTop: "20px",
          padding: "12px 20px",
          borderRadius: "8px",
          background: "#7865f5",
          color: "#ffffff",
          textDecoration: "none",
          fontWeight: 600,
        }}
      >
        Back to Dashboard
      </a>
    </div>
  );
}

function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("vaultpay_user"));
    } catch {
      return null;
    }
  });

  // Save user details after successful login
  const handleLogin = (data) => {
    localStorage.setItem("vaultpay_token", data.token);
    localStorage.setItem(
      "vaultpay_user",
      JSON.stringify(data.user)
    );

    setUser(data.user);
  };

  // Clear session after logout
  const handleLogout = () => {
    localStorage.removeItem("vaultpay_token");
    localStorage.removeItem("vaultpay_user");

    setUser(null);
  };

  return (
    <BrowserRouter>
      <Routes>
        {/* Login page */}
        <Route
          path="/login"
          element={
            user ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <AuthPage onLogin={handleLogin} api={API} />
            )
          }
        />

        {/* Registration page */}
        <Route
          path="/register"
          element={
            user ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <AuthPage
                onLogin={handleLogin}
                register
                api={API}
              />
            )
          }
        />

        {/* Common dashboard for logged-in users */}
        <Route
          path="/dashboard"
          element={
            user ? (
              <Dashboard
                user={user}
                onLogout={handleLogout}
                api={API}
              />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* Admin-only dashboard */}
        <Route
          path="/admin/dashboard"
          element={
            !user ? (
              <Navigate to="/login" replace />
            ) : user.role === "admin" ? (
              <Dashboard
                user={user}
                onLogout={handleLogout}
                api={API}
              />
            ) : (
              <ForbiddenPage />
            )
          }
        />

        {/* Successful payment */}
        <Route
          path="/payment/success"
          element={<PaymentResult success />}
        />

        {/* Cancelled payment */}
        <Route
          path="/payment/cancel"
          element={<PaymentResult />}
        />

        {/* Handle unknown routes */}
        <Route
          path="*"
          element={
            <Navigate
              to={user ? "/dashboard" : "/login"}
              replace
            />
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
