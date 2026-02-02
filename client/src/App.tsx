import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./contexts/AuthContext";
import Layout from "./layouts/Layout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import TenantSelect from "./pages/TenantSelect";
import Dashboard from "./pages/Dashboard";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { token, loading } = useAuth();
  if (loading) return <div className="app-loading">Loading…</div>;
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RequireTenant({ children }: { children: React.ReactNode }) {
  const { currentTenant, tenants } = useAuth();
  if (tenants.length === 0) return <TenantSelect />;
  if (!currentTenant) return <TenantSelect />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/select" element={<ProtectedRoute><TenantSelect /></ProtectedRoute>} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <RequireTenant>
              <Layout />
            </RequireTenant>
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
