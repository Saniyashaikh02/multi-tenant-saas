import type { Request, Response, NextFunction } from "express";

export type TenantRole = "admin" | "member" | "viewer";

/** Role hierarchy: admin > member > viewer */
const ROLE_ORDER: Record<TenantRole, number> = { admin: 3, member: 2, viewer: 1 };

function hasMinimumRole(userRole: string, required: TenantRole): boolean {
  const userLevel = ROLE_ORDER[userRole as TenantRole] ?? 0;
  const requiredLevel = ROLE_ORDER[required];
  return userLevel >= requiredLevel;
}

/**
 * Restricts route to users with at least the given tenant role.
 * Must be used after requireAuth and requireTenant (req.tenantMembership must be set).
 */
export function requireRole(minRole: TenantRole) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const membership = req.tenantMembership;
    if (!membership) {
      res.status(403).json({ error: "Tenant context required" });
      return;
    }
    if (!hasMinimumRole(membership.role, minRole)) {
      res.status(403).json({ error: "Insufficient permissions" });
      return;
    }
    next();
  };
}
