import { useState } from "react";
import { useAuth } from "../contexts/AuthContext";

export default function TenantSwitcher() {
  const { tenants, currentTenant, setCurrentTenant } = useAuth();
  const [open, setOpen] = useState(false);

  if (tenants.length === 0) return null;
  if (tenants.length === 1) {
    return (
      <span className="tenant-switcher-single">
        {currentTenant?.name ?? "—"}
      </span>
    );
  }

  return (
    <div className="tenant-switcher">
      <button
        type="button"
        className="btn btn-ghost tenant-switcher-trigger"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        {currentTenant?.name ?? "Select tenant"} ▾
      </button>
      {open && (
        <>
          <div className="tenant-switcher-backdrop" onClick={() => setOpen(false)} aria-hidden />
          <ul className="tenant-switcher-dropdown">
            {tenants.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  className={currentTenant?.id === t.id ? "active" : ""}
                  onClick={() => {
                    setCurrentTenant(t);
                    setOpen(false);
                  }}
                >
                  {t.name}
                  <span className="role-badge">{t.role}</span>
                </button>
              </li>
            ))}
            <li>
              <Link to="/select" className="tenant-switcher-create" onClick={() => setOpen(false)}>
                + New organization
              </Link>
            </li>
          </ul>
        </>
      )}
    </div>
  );
}
