import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authApi, tenantsApi, type TenantWithRole, type User } from "../api/client";

type AuthState = {
  user: User | null;
  token: string | null;
  tenants: TenantWithRole[];
  currentTenant: TenantWithRole | null;
  loading: boolean;
};

type AuthContextValue = AuthState & {
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
  setCurrentTenant: (tenant: TenantWithRole | null) => void;
  refreshTenants: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const TOKEN_KEY = "saas_token";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [tenants, setTenants] = useState<TenantWithRole[]>([]);
  const [currentTenant, setCurrentTenantState] = useState<TenantWithRole | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshTenants = useCallback(async () => {
    if (!token) return;
    try {
      const list = await tenantsApi.list(token);
      setTenants(list);
      setCurrentTenantState((prev) => (prev ? list.find((t) => t.id === prev.id) ?? list[0] ?? null : list[0] ?? null));
    } catch {
      setTenants([]);
      setCurrentTenantState(null);
    }
  }, [token]);

  useEffect(() => {
    if (!token) {
      setUser(null);
      setTenants([]);
      setCurrentTenantState(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const me = await authApi.me(token);
        if (!cancelled) setUser(me);
        const list = await tenantsApi.list(token);
        if (!cancelled) {
          setTenants(list);
          setCurrentTenantState((prev) => (prev ? list.find((t) => t.id === prev.id) ?? list[0] ?? null : list[0] ?? null));
        }
      } catch {
        if (!cancelled) {
          setToken(null);
          localStorage.removeItem(TOKEN_KEY);
          setUser(null);
          setTenants([]);
          setCurrentTenantState(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [token]);

  const login = useCallback(async (email: string, password: string) => {
    const { user: u, token: t } = await authApi.login({ email, password });
    localStorage.setItem(TOKEN_KEY, t);
    setToken(t);
    setUser(u);
    const list = await tenantsApi.list(t);
    setTenants(list);
    setCurrentTenantState(list[0] ?? null);
  }, []);

  const register = useCallback(async (email: string, password: string, name: string) => {
    const { user: u, token: t } = await authApi.register({ email, password, name });
    localStorage.setItem(TOKEN_KEY, t);
    setToken(t);
    setUser(u);
    const list = await tenantsApi.list(t);
    setTenants(list);
    setCurrentTenantState(list[0] ?? null);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setTenants([]);
    setCurrentTenantState(null);
  }, []);

  const setCurrentTenant = useCallback((tenant: TenantWithRole | null) => {
    setCurrentTenantState(tenant);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      tenants,
      currentTenant,
      loading,
      login,
      register,
      logout,
      setCurrentTenant,
      refreshTenants,
    }),
    [user, token, tenants, currentTenant, loading, login, register, logout, setCurrentTenant, refreshTenants]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
