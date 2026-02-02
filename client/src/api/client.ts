const API_BASE = "/api";

export type TenantWithRole = {
  id: string;
  name: string;
  plan: string;
  role: string;
  membershipId: string;
  createdAt: string;
};

export type User = {
  id: string;
  email: string;
  name: string;
  createdAt: string;
};

export type Project = {
  id: string;
  tenantId: string;
  name: string;
  description: string | null;
  createdBy: string;
  createdAt: string;
  creator: { id: string; name: string; email: string };
};

export type ActivityLog = {
  id: string;
  tenantId: string;
  userId: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
  user: { id: string; name: string; email: string };
};

export type TenantUser = {
  id: string;
  email: string;
  name: string;
  role: string;
  status: string;
  joinedAt: string;
};

/** Build headers with JWT and optional x-tenant-id for tenant-scoped requests */
export function apiHeaders(token: string | null, tenantId?: string | null): HeadersInit {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (tenantId) headers["x-tenant-id"] = tenantId;
  return headers;
}

async function handleRes<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error((err as { error?: string }).error ?? "Request failed");
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export async function api<T>(
  path: string,
  options: RequestInit & { token?: string | null; tenantId?: string | null } = {}
): Promise<T> {
  const { token, tenantId, ...init } = options;
  const headers = apiHeaders(token ?? null, tenantId);
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { ...headers, ...(init.headers as Record<string, string>) },
  });
  return handleRes<T>(res);
}

// Auth
export const authApi = {
  register: (body: { email: string; password: string; name: string }) =>
    api<{ user: User; token: string }>("/auth/register", { method: "POST", body: JSON.stringify(body) }),
  login: (body: { email: string; password: string }) =>
    api<{ user: User; token: string }>("/auth/login", { method: "POST", body: JSON.stringify(body) }),
  me: (token: string) =>
    api<User>("/auth/me", { token }),
};

// Tenants (no tenant header)
export const tenantsApi = {
  list: (token: string) => api<TenantWithRole[]>("/tenants", { token }),
  create: (token: string, body: { name: string; plan?: string }) =>
    api<TenantWithRole>("/tenants", { method: "POST", token, body: JSON.stringify(body) }),
};

// Tenant users (require tenant header)
export const tenantUsersApi = {
  list: (token: string, tenantId: string) =>
    api<TenantUser[]>(`/tenants/${tenantId}/users`, { token, tenantId }),
  invite: (token: string, tenantId: string, body: { email: string; role: string }) =>
    api<TenantUser>(`/tenants/${tenantId}/users/invite`, {
      method: "POST",
      token,
      tenantId,
      body: JSON.stringify(body),
    }),
};

// Projects (require tenant header)
export const projectsApi = {
  list: (token: string, tenantId: string) =>
    api<Project[]>("/projects", { token, tenantId }),
  create: (token: string, tenantId: string, body: { name: string; description?: string }) =>
    api<Project>("/projects", { method: "POST", token, tenantId, body: JSON.stringify(body) }),
  update: (token: string, tenantId: string, id: string, body: { name?: string; description?: string }) =>
    api<Project>(`/projects/${id}`, { method: "PATCH", token, tenantId, body: JSON.stringify(body) }),
  delete: (token: string, tenantId: string, id: string) =>
    api<void>(`/projects/${id}`, { method: "DELETE", token, tenantId }),
};

// Activity (require tenant header)
export const activityApi = {
  list: (token: string, tenantId: string) =>
    api<ActivityLog[]>("/activity", { token, tenantId }),
};
