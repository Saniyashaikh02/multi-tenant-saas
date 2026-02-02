import type { Request, Response, NextFunction } from "express";
import { prisma } from "../lib/db.js";

/** Header used to select current tenant; all tenant-scoped routes must send this */
export const TENANT_HEADER = "x-tenant-id";

/**
 * Validates X-Tenant-Id header and ensures the authenticated user is a member of that tenant.
 * Sets req.tenantId and req.tenantMembership. Rejects cross-tenant or unauthorized access.
 */
export async function requireTenant(req: Request, res: Response, next: NextFunction): Promise<void> {
  const tenantId = req.headers[TENANT_HEADER] as string | undefined;
  const userId = req.userId;

  if (!userId) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  if (!tenantId) {
    res.status(400).json({ error: "Missing x-tenant-id header" });
    return;
  }

  // Tenant isolation: only allow access if user is an active member of this tenant
  const membership = await prisma.tenantUser.findFirst({
    where: {
      tenantId,
      userId,
      status: "active",
    },
    include: { tenant: true },
  });

  if (!membership) {
    res.status(403).json({ error: "Not a member of this tenant or access denied" });
    return;
  }

  req.tenantId = tenantId;
  req.tenantMembership = membership;
  next();
}
