import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import AppLayout from './layouts/AppLayout';
import LoginPage from './pages/LoginPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import UserDashboardPage from './pages/UserDashboardPage';
import RepositoryPage from './pages/RepositoryPage';
import ClientsPage from './pages/ClientsPage';
import MonthlyWorkspacePage from './pages/MonthlyWorkspacePage';
import AdminUploadsPage from './pages/AdminUploadsPage';
import SecurityAuditPage from './pages/SecurityAuditPage';
import ApiKeyManagerPage from './pages/ApiKeyManagerPage';
import AISupportPage from './pages/AISupportPage';
import NotificationsPage from './pages/NotificationsPage';
import SettingsPage from './pages/SettingsPage';
import PrototypeApp from './prototype/PrototypeApp';

function ProtectedRoute({ children, adminOnly = false }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center" style={{ background: 'var(--gp-bg)' }}>
        <div className="spinner-border text-primary" role="status" />
      </div>
    );
  }
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/dashboard" replace />;
  return children;
}

function PublicRoute({ children }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  if (loading) return null;
  if (isAuthenticated) return <Navigate to={isAdmin ? '/admin/dashboard' : '/dashboard'} replace />;
  return children;
}

function RoleHomeRedirect() {
  const { isAdmin } = useAuth();
  return <Navigate to={isAdmin ? '/admin/dashboard' : '/dashboard'} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/prototype" element={<PrototypeApp />} />
        <Route
          path="/*"
          element={
            <AuthProvider>
              <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
              <Routes>
                <Route
                  path="login"
                  element={
                    <PublicRoute>
                      <LoginPage />
                    </PublicRoute>
                  }
                />
                <Route
                  path="/"
                  element={
                    <ProtectedRoute>
                      <AppLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<RoleHomeRedirect />} />
                  <Route
                    path="admin/dashboard"
                    element={
                      <ProtectedRoute adminOnly>
                        <AdminDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="dashboard" element={<UserDashboardPage />} />
                  <Route path="repository" element={<RepositoryPage />} />
                  <Route path="clients" element={<ClientsPage />} />
                  <Route path="monthly" element={<MonthlyWorkspacePage />} />
                  <Route
                    path="admin/uploads"
                    element={
                      <ProtectedRoute adminOnly>
                        <AdminUploadsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="admin/security-audit"
                    element={
                      <ProtectedRoute adminOnly>
                        <SecurityAuditPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="admin/api-keys"
                    element={
                      <ProtectedRoute adminOnly>
                        <ApiKeyManagerPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="ai-support" element={<AISupportPage />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                  <Route path="settings" element={<SettingsPage />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </AuthProvider>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
