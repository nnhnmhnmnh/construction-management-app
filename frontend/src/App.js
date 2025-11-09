// src/App.jsx
import React from "react";
import { jwtDecode } from 'jwt-decode';
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import AdminLogin from "./pages/AdminLogin";
import ProductManagement from "./pages/ProductManagement";
import AdminLayout from "./components/AdminLayout";
import CustomerManagement from "./pages/CustomerManagement";
import QuotationBuilderPage from "./pages/QuotationBuilderPage";
import QuotationHistory from "./pages/QuotationHistory";
import OrderList from "./pages/OrderList";
import DeliveryCalendar from "./pages/DeliveryCalendar";
import Dashboard from "./pages/Dashboard";

const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem("adminToken");
  if (!token) return <Navigate to="/login" />;

  try {
    const decoded = jwtDecode(token);
    const now = Date.now() / 1000;
    if (decoded.exp < now) {
      localStorage.removeItem("adminToken");
      return <Navigate to="/login" />;
    }
    return children;
  } catch (err) {
    return <Navigate to="/login" />;
  }
};

function App() {

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<AdminLogin onLoginSuccess={() => window.location.href = "/"} />} />

        <Route path="/" element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }>

          <Route path="products" element={<ProductManagement />} />
          <Route path="quotation-builder" element={<QuotationBuilderPage />} />
          <Route path="customers" element={<CustomerManagement />} />
          <Route path="quotation-history" element={<QuotationHistory />} />
          <Route path="orders" element={<OrderList />} />
          <Route path="delivery-calendar" element={<DeliveryCalendar />} />
          <Route path="dashboard" element={<Dashboard />} />

          <Route index element={<ProductManagement />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
