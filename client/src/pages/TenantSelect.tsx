import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { tenantsApi } from "../api/client";
import "./TenantSelect.css";

export default function TenantSelect() {
  const { token, tenants, setCurrentTenant, refreshTenants } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !name.trim()) return;
    setError("");
    setCreating(true);
    try {
      await tenantsApi.create(token, { name: name.trim() });
      await refreshTenants();
      setName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create organization");
    } finally {
      setCreating(false);
    }
  }

  if (tenants.length > 0) {
    return (
      <div className="tenant-select-page">
        <div className="card tenant-select-card">
          <h1>Select organization</h1>
          <p className="tenant-select-subtitle">Choose an organization to continue, or create a new one.</p>
          <ul className="tenant-select-list">
            {tenants.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  className="btn tenant-select-item"
                  onClick={() => {
                    setCurrentTenant(t);
                    navigate("/", { replace: true });
                  }}
                >
                  <span className="tenant-name">{t.name}</span>
                  <span className="role-badge">{t.role}</span>
                </button>
              </li>
            ))}
          </ul>
          <form onSubmit={handleCreate} className="tenant-select-create">
            <div className="form-group">
              <label htmlFor="org-name">New organization name</label>
              <input
                id="org-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Acme Inc"
                disabled={creating}
              />
            </div>
            {error && <div className="auth-error">{error}</div>}
            <button type="submit" className="btn btn-primary" disabled={creating || !name.trim()}>
              {creating ? "Creating…" : "Create organization"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="tenant-select-page">
      <div className="card tenant-select-card">
        <h1>Create your first organization</h1>
        <p className="tenant-select-subtitle">You need at least one organization (tenant) to use the dashboard.</p>
        <form onSubmit={handleCreate}>
          <div className="form-group">
            <label htmlFor="org-name">Organization name</label>
            <input
              id="org-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Acme Inc"
              required
              disabled={creating}
            />
          </div>
          {error && <div className="auth-error">{error}</div>}
          <button type="submit" className="btn btn-primary" disabled={creating || !name.trim()}>
            {creating ? "Creating…" : "Create organization"}
          </button>
        </form>
      </div>
    </div>
  );
}
