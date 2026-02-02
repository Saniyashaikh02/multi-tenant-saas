import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/db.js";
import { logActivity } from "../lib/activity.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const createTenantSchema = z.object({
  name: z.string().min(1),
  plan: z.string().optional().default("free"),
});

/** POST /tenants - Create tenant; caller becomes admin */
router.post("/", requireAuth, async (req, res) => {
  const parsed = createTenantSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
    return;
  }
  const { name, plan } = parsed.data;
  const userId = req.userId!;

  const tenant = await prisma.tenant.create({
    data: { name, plan },
  });

  // Creator is admin; tenant isolation: membership links user to tenant
  const membership = await prisma.tenantUser.create({
    data: {
      tenantId: tenant.id,
      userId,
      role: "admin",
      status: "active",
    },
  });

  await logActivity({
    tenantId: tenant.id,
    userId,
    action: "created",
    entityType: "tenant",
    entityId: tenant.id,
  });

  res.status(201).json({
    ...tenant,
    role: membership.role,
    membershipId: membership.id,
  });
});

/** GET /tenants - List tenants the user is a member of */
router.get("/", requireAuth, async (req, res) => {
  const userId = req.userId!;

  const memberships = await prisma.tenantUser.findMany({
    where: { userId, status: "active" },
    include: { tenant: true },
    orderBy: { createdAt: "desc" },
  });

  const tenants = memberships.map((m) => ({
    ...m.tenant,
    role: m.role,
    membershipId: m.id,
  }));

  res.json(tenants);
});

export default router;
