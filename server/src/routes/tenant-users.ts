import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/db.js";
import { logActivity } from "../lib/activity.js";
import { requireAuth } from "../middleware/auth.js";
import { requireTenant } from "../middleware/tenant.js";
import { requireRole } from "../middleware/roles.js";

const router = Router();

const inviteSchema = z.object({
  email: z.string().email(),
  role: z.enum(["admin", "member", "viewer"]),
});

/** Ensure URL tenantId matches x-tenant-id header to prevent cross-tenant abuse */
function requireTenantParamMatch(req: { params: { tenantId?: string }; tenantId?: string }, res: any, next: () => void) {
  if (req.params.tenantId && req.tenantId && req.params.tenantId !== req.tenantId) {
    res.status(403).json({ error: "Tenant ID in URL does not match selected tenant" });
    return;
  }
  next();
}

/** GET /tenants/:tenantId/users - List users in tenant (tenant-scoped, role-aware) */
router.get(
  "/:tenantId/users",
  requireAuth,
  requireTenant,
  requireTenantParamMatch,
  requireRole("viewer"),
  async (req, res) => {
    const tenantId = req.tenantId!;

    // Tenant isolation: only users belonging to this tenant
    const memberships = await prisma.tenantUser.findMany({
      where: { tenantId, status: "active" },
      include: { user: { select: { id: true, email: true, name: true } } },
      orderBy: { createdAt: "desc" },
    });

    const users = memberships.map((m) => ({
      id: m.user.id,
      email: m.user.email,
      name: m.user.name,
      role: m.role,
      status: m.status,
      joinedAt: m.createdAt,
    }));

    res.json(users);
  }
);

/** POST /tenants/:tenantId/users/invite - Invite user by email (admin only) */
router.post(
  "/:tenantId/users/invite",
  requireAuth,
  requireTenant,
  requireTenantParamMatch,
  requireRole("admin"),
  async (req, res) => {
    const tenantId = req.tenantId!;
    const parsed = inviteSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
      return;
    }
    const { email, role } = parsed.data;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      res.status(404).json({ error: "User not found with this email" });
      return;
    }

    const existing = await prisma.tenantUser.findUnique({
      where: { tenantId_userId: { tenantId, userId: user.id } },
    });
    if (existing) {
      res.status(409).json({ error: "User already in this tenant" });
      return;
    }

    const membership = await prisma.tenantUser.create({
      data: {
        tenantId,
        userId: user.id,
        role,
        status: "active",
      },
      include: { user: { select: { id: true, email: true, name: true } } },
    });

    await logActivity({
      tenantId,
      userId: req.userId!,
      action: "invited",
      entityType: "tenant_user",
      entityId: membership.id,
    });

    res.status(201).json({
      id: membership.user.id,
      email: membership.user.email,
      name: membership.user.name,
      role: membership.role,
      status: membership.status,
    });
  }
);

export default router;
