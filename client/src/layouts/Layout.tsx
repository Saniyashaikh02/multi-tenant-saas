import { Outlet, Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import TenantSwitcher from "../components/TenantSwitcher";
import Nav from "../components/Nav";
import "./Layout.css";

export default function Layout() {
  const { user, currentTenant, logout } = useAuth();

  return (
    <div className="layout">
      {/* HEADER */}
      <header className="layout-header">
        <div className="layout-brand">SaaS Dashboard</div>

        <div className="layout-actions">
          <TenantSwitcher />

          {/* 👤 USER NAME → PROFILE LINK */}
          <Link to="/profile" className="layout-user">
            {user?.name ?? user?.email}
          </Link>

          <button type="button" className="btn btn-ghost" onClick={logout}>
            Log out
          </button>
        </div>
      </header>

      {/* SIDEBAR */}
      <aside className="layout-sidebar">
        {currentTenant && (
          <div className="sidebar-tenant">
            <strong>{currentTenant.name}</strong>
            <span className="role-badge">{currentTenant.role}</span>
          </div>
        )}

        {/* Existing navigation */}
        <Nav />
      </aside>

      {/* MAIN CONTENT */}
      <main className="layout-main">
        <Outlet />
      </main>
    </div>
  );
}
