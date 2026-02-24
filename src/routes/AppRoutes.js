import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";

// Pages & Forms
import LoginForm from "../form/_LoginForm";
import AdminRegisterForm from "../form/_AdminRegisterForm"; // Import the Register Form
import AdminRegisterGate from "../form/AdminRegisterGate"
import Dashboard from "../pages/_Dashboard";
import Camera from "../pages/_Camera";
import Alert from "../pages/_Alert";
import Settings from "../pages/_Settings";
import SystemUsers from "../pages/admin/_SystemUsers";

// Layouts
import AuthLayout from "../layouts/AuthLayout";
import MainLayout from "../layouts/MainLayout";

// Utilities
import { ToastContainer } from "react-toastify";
import useAuthStatus from "../hooks/useAuthStatus";

/* =====================
    ROUTE GUARDS
===================== */

const ProtectedRoute = ({ user, children }) => {
  if (!user) return <Navigate to="/login" replace />;
  return children;
};

const AdminRoute = ({ user, role, children }) => {
  if (!user) return <Navigate to="/login" replace />
  if (role !== "admin") return <Navigate to="/" replace />; // HARD BLOCK
  return children;
};



/* =====================
    LOADER & ROOT HANDLER
===================== */

const AuthLoader = ({ loading, children }) => {
  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center text-xl font-semibold">
        Checking authentication...
      </div>
    );
  }

  return children;
};


const RootHandler = () => {
  return <Dashboard />;
};


/* =====================
    MAIN ROUTER
===================== */

const AppRoutes = () => {
  const { user, role, loading } = useAuthStatus();

  return (
    <div>
      <ToastContainer theme="dark" />

      <AuthLoader loading={loading} user={user} role={role}>
        <Routes>
          {/* ================= PUBLIC ROUTES ================= */}
          
          {/* 1. Standard User Login */}
          <Route
            path="/login"
            element={
              !user ? (
                <AuthLayout>
                  <LoginForm />
                </AuthLayout>
              ) : (
                <Navigate to="/" replace />
              )
            }
          />

          <Route
            path="/admin-register-gate"
            element={
              !user ? (
                <AdminRegisterGate />
              ) : (
                <Navigate to="/" replace />
              )
            }
          />


          {/* 3. Admin Register (NEWLY ADDED) */}
          <Route
            path="/admin-register"
            element={
              !user ? (
                // Using a div center wrapper similar to admin-login
                <div className="flex w-full h-screen items-center justify-center bg-gray-100 p-4">
                   <AdminRegisterForm /> 
                </div>
              ) : (
                <Navigate to="/" replace />
              )
            }
          />

          {/* ================= PROTECTED ROUTES ================= */}
          <Route
            element={
              <ProtectedRoute user={user}>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<RootHandler role={role} />} />
            <Route path="/camera" element={<Camera />} />
            <Route path="/alert" element={<Alert />} />
            <Route path="/settings" element={<Settings />} />

            <Route
              path="/system-users"
              element={
                <AdminRoute user={user} role={role}>
                  <SystemUsers />
                </AdminRoute>
              }
            />
          </Route>

          {/* ================= FALLBACK ================= */}
          <Route
            path="*"
            element={<Navigate to={user ? "/" : "/login"} replace />}
          />
        </Routes>
      </AuthLoader>
    </div>
  );
};

export default AppRoutes;