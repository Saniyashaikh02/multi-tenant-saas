import { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { projectsApi, activityApi, tenantUsersApi } from "../api/client";
import type { Project, ActivityLog, TenantUser } from "../api/client";
import "./Dashboard.css";

const canEditProjects = (role: string) => role === "admin" || role === "member";
const canInvite = (role: string) => role === "admin";

export default function Dashboard() {
  const { token, currentTenant } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [activity, setActivity] = useState<ActivityLog[]>([]);
  const [users, setUsers] = useState<TenantUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showNewProject, setShowNewProject] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"member" | "viewer">("member");

  const tenantId = currentTenant?.id ?? "";
  const role = currentTenant?.role ?? "viewer";

  useEffect(() => {
    if (!token || !tenantId) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const [p, a, u] = await Promise.all([
          projectsApi.list(token, tenantId),
          activityApi.list(token, tenantId),
          canInvite(role) ? tenantUsersApi.list(token, tenantId) : Promise.resolve([]),
        ]);
        if (!cancelled) {
          setProjects(p);
          setActivity(a);
          setUsers(u);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load");
      } finally {
        if (!cancelled) setLoading(false);
        }
    })();
    return () => { cancelled = true; };
  }, [token, tenantId, role]);

  async function createProject(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !tenantId || !newName.trim()) return;
    try {
      const p = await projectsApi.create(token, tenantId, { name: newName.trim(), description: newDesc.trim() || undefined });
      setProjects((prev) => [p, ...prev]);
      setActivity((prev) => [{
        id: p.id,
        tenantId,
        userId: "",
        action: "created",
        entityType: "project",
        entityId: p.id,
        createdAt: p.createdAt,
        user: p.creator,
      } as ActivityLog, ...prev.slice(0, 49)]);
      setShowNewProject(false);
      setNewName("");
      setNewDesc("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create project");
    }
  }

  async function updateProject(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !tenantId || !editingId) return;
    try {
      const p = await projectsApi.update(token, tenantId, editingId, {
        name: editName.trim(),
        description: editDesc.trim() || undefined,
      });
      setProjects((prev) => prev.map((x) => (x.id === editingId ? p : x)));
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update project");
    }
  }

  async function deleteProject(id: string) {
    if (!token || !tenantId) return;
    if (!confirm("Delete this project?")) return;
    try {
      await projectsApi.delete(token, tenantId, id);
      setProjects((prev) => prev.filter((x) => x.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete project");
    }
  }

  function startEdit(p: Project) {
    setEditingId(p.id);
    setEditName(p.name);
    setEditDesc(p.description ?? "");
  }

  async function inviteUser(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !tenantId || !inviteEmail.trim()) return;
    try {
      await tenantUsersApi.invite(token, tenantId, { email: inviteEmail.trim(), role: inviteRole });
      const u = await tenantUsersApi.list(token, tenantId);
      setUsers(u);
      setShowInvite(false);
      setInviteEmail("");
      setInviteRole("member");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to invite");
    }
  }

  if (loading) return <div className="dashboard-loading">Loading dashboard…</div>;
  if (error) return <div className="dashboard-error card">{error}</div>;

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>Dashboard</h1>
        <p className="dashboard-subtitle">Tenant: {currentTenant?.name} · Role: {role}</p>
      </header>

      <div className="dashboard-grid">
        <section className="card dashboard-section">
          <div className="card-header">
            <h2>Projects</h2>
            {canEditProjects(role) && (
              <button type="button" className="btn btn-primary" onClick={() => setShowNewProject(true)}>
                New project
              </button>
            )}
          </div>
          {showNewProject && (
            <form onSubmit={createProject} className="dashboard-form">
              <div className="form-group">
                <label>Name</label>
                <input value={newName} onChange={(e) => setNewName(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea value={newDesc} onChange={(e) => setNewDesc(e.target.value)} rows={2} />
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary">Create</button>
                <button type="button" className="btn btn-ghost" onClick={() => setShowNewProject(false)}>Cancel</button>
              </div>
            </form>
          )}
          <ul className="project-list">
            {projects.length === 0 && !showNewProject && (
              <li className="project-list-empty">No projects yet.</li>
            )}
            {projects.map((p) => (
              <li key={p.id} className="project-item">
                {editingId === p.id ? (
                  <form onSubmit={updateProject} className="dashboard-form inline">
                    <div className="form-group">
                      <input value={editName} onChange={(e) => setEditName(e.target.value)} required />
                    </div>
                    <div className="form-group">
                      <textarea value={editDesc} onChange={(e) => setEditDesc(e.target.value)} rows={2} />
                    </div>
                    <div className="form-actions">
                      <button type="submit" className="btn btn-primary">Save</button>
                      <button type="button" className="btn btn-ghost" onClick={() => setEditingId(null)}>Cancel</button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="project-info">
                      <strong>{p.name}</strong>
                      {p.description && <p className="project-desc">{p.description}</p>}
                      <span className="project-meta">By {p.creator.name}</span>
                    </div>
                    {canEditProjects(role) && (
                      <div className="project-actions">
                        <button type="button" className="btn btn-ghost" onClick={() => startEdit(p)}>Edit</button>
                        <button type="button" className="btn btn-ghost btn-danger" onClick={() => deleteProject(p.id)}>Delete</button>
                      </div>
                    )}
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="card dashboard-section">
          <div className="card-header">
            <h2>Activity</h2>
          </div>
          <ul className="activity-list">
            {activity.length === 0 && <li className="activity-empty">No activity yet.</li>}
            {activity.map((log) => (
              <li key={log.id} className="activity-item">
                <span className="activity-action">{log.user.name}</span>{" "}
                <span className="activity-verb">{log.action}</span>{" "}
                <span className="activity-entity">{log.entityType}</span>
                <span className="activity-time">{new Date(log.createdAt).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        </section>

        {canInvite(role) && (
          <section className="card dashboard-section">
            <div className="card-header">
              <h2>Team</h2>
              <button type="button" className="btn btn-primary" onClick={() => setShowInvite(true)}>
                Invite
              </button>
            </div>
            {showInvite && (
              <form onSubmit={inviteUser} className="dashboard-form">
                <div className="form-group">
                  <label>Email</label>
                  <input type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label>Role</label>
                  <select value={inviteRole} onChange={(e) => setInviteRole(e.target.value as "member" | "viewer")}>
                    <option value="member">Member</option>
                    <option value="viewer">Viewer</option>
                  </select>
                </div>
                <div className="form-actions">
                  <button type="submit" className="btn btn-primary">Invite</button>
                  <button type="button" className="btn btn-ghost" onClick={() => setShowInvite(false)}>Cancel</button>
                </div>
              </form>
            )}
            <ul className="user-list">
              {users.map((u) => (
                <li key={u.id} className="user-item">
                  <span className="user-name">{u.name}</span>
                  <span className="user-email">{u.email}</span>
                  <span className="role-badge">{u.role}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
