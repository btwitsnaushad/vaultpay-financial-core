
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
  baseURL: "http://localhost:5000/api",
});

// Add JWT token to protected requests
API.interceptors.request.use((config) => {
  const token = localStorage.getItem("vaultpay_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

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
    localStorage.setItem("vaultpay_user", JSON.stringify(data.user));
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

        <Route
          path="/payment/success"
          element={<PaymentResult success />}
        />

        <Route
          path="/payment/cancel"
          element={<PaymentResult />}
        />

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
