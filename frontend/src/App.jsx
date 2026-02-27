import React from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Search from "./pages/Search";
import Upload from "./pages/Upload";
import DocumentView from "./pages/DocumentView";
import Analytics from "./pages/Analytics";
import Bookmarks from "./pages/Bookmarks";
import Admin from "./pages/Admin";

const roleOrder = ["viewer", "staff", "manager", "admin"];

const roleAllowed = (userRole, allowedRoles) => {
  if (!allowedRoles || allowedRoles.length === 0) return true;
  return allowedRoles.includes(userRole);
};

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { currentUser, loading, userRole } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a1a] flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!roleAllowed(userRole, allowedRoles)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

const AppShell = ({ children }) => {
  const location = useLocation();
  const { currentUser } = useAuth();

  return (
    <div className="app-shell app-shell-gradient bg-[#0a0a1a]">
      {currentUser && <Navbar />}
      <main
        className={`relative mx-auto max-w-6xl lg:max-w-7xl px-4 sm:px-6 pb-10 ${
          currentUser ? "pt-24" : "pt-10"
        }`}
      >
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          {children}
        </motion.div>
      </main>
    </div>
  );
};

const App = () => {
  const { currentUser } = useAuth();

  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate to={currentUser ? "/dashboard" : "/login"} replace />}
      />
      <Route
        path="/login"
        element={
          <AppShell>
            <Login />
          </AppShell>
        }
      />
      <Route
        path="/register"
        element={
          <AppShell>
            <Register />
          </AppShell>
        }
      />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute allowedRoles={["viewer", "staff", "manager", "admin"]}>
            <AppShell>
              <Dashboard />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/search"
        element={
          <ProtectedRoute allowedRoles={["viewer", "staff", "manager", "admin"]}>
            <AppShell>
              <Search />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/upload"
        element={
          <ProtectedRoute allowedRoles={["staff", "manager", "admin"]}>
            <AppShell>
              <Upload />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/document/:id"
        element={
          <ProtectedRoute allowedRoles={["viewer", "staff", "manager", "admin"]}>
            <AppShell>
              <DocumentView />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/analytics"
        element={
          <ProtectedRoute allowedRoles={["manager", "admin"]}>
            <AppShell>
              <Analytics />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/bookmarks"
        element={
          <ProtectedRoute allowedRoles={["viewer", "staff", "manager", "admin"]}>
            <AppShell>
              <Bookmarks />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <AppShell>
              <Admin />
            </AppShell>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
};

export default App;
