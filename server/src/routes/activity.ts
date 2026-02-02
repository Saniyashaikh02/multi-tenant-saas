import { Router } from "express";
import { prisma } from "../lib/db.js";
import { requireAuth } from "../middleware/auth.js";
import { requireTenant } from "../middleware/tenant.js";
import { requireRole } from "../middleware/roles.js";

const router = Router();

/** GET /activity - Tenant-scoped activity feed */
router.get(
  "/",
  requireAuth,
  requireTenant,
  requireRole("viewer"),
  async (req, res) => {
    const tenantId = req.tenantId!;

    const logs = await prisma.activityLog.findMany({
      where: { tenantId },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    res.json(logs);
  }
);

export default router;
