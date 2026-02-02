import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/db.js";
import { logActivity } from "../lib/activity.js";
import { requireAuth } from "../middleware/auth.js";
import { requireTenant } from "../middleware/tenant.js";
import { requireRole } from "../middleware/roles.js";

const router = Router();

const createProjectSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});

const updateProjectSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
});

/** GET /projects - List projects for current tenant (tenant isolation) */
router.get(
  "/",
  requireAuth,
  requireTenant,
  requireRole("viewer"),
  async (req, res) => {
    const tenantId = req.tenantId!;

    const projects = await prisma.project.findMany({
      where: { tenantId },
      include: {
        creator: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json(projects);
  }
);

/** POST /projects - Create project (member or admin) */
router.post(
  "/",
  requireAuth,
  requireTenant,
  requireRole("member"),
  async (req, res) => {
    const tenantId = req.tenantId!;
    const userId = req.userId!;
    const parsed = createProjectSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
      return;
    }
    const { name, description } = parsed.data;

    const project = await prisma.project.create({
      data: {
        tenantId,
        name,
        description: description ?? null,
        createdBy: userId,
      },
      include: {
        creator: { select: { id: true, name: true, email: true } },
      },
    });

    await logActivity({
      tenantId,
      userId,
      action: "created",
      entityType: "project",
      entityId: project.id,
    });

    res.status(201).json(project);
  }
);

/** PATCH /projects/:id - Update project (member or admin); tenant-scoped */
router.patch(
  "/:id",
  requireAuth,
  requireTenant,
  requireRole("member"),
  async (req, res) => {
    const tenantId = req.tenantId!;
    const userId = req.userId!;
    const projectId = req.params.id;
    const parsed = updateProjectSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
      return;
    }

    // Tenant isolation: only update if project belongs to current tenant
    const existing = await prisma.project.findFirst({
      where: { id: projectId, tenantId },
    });
    if (!existing) {
      res.status(404).json({ error: "Project not found" });
      return;
    }

    const project = await prisma.project.update({
      where: { id: projectId },
      data: parsed.data,
      include: {
        creator: { select: { id: true, name: true, email: true } },
      },
    });

    await logActivity({
      tenantId,
      userId,
      action: "updated",
      entityType: "project",
      entityId: project.id,
    });

    res.json(project);
  }
);

/** DELETE /projects/:id - Delete project (member or admin); tenant-scoped */
router.delete(
  "/:id",
  requireAuth,
  requireTenant,
  requireRole("member"),
  async (req, res) => {
    const tenantId = req.tenantId!;
    const userId = req.userId!;
    const projectId = req.params.id;

    // Tenant isolation: only delete if project belongs to current tenant
    const existing = await prisma.project.findFirst({
      where: { id: projectId, tenantId },
    });
    if (!existing) {
      res.status(404).json({ error: "Project not found" });
      return;
    }

    await prisma.project.delete({ where: { id: projectId } });

    await logActivity({
      tenantId,
      userId,
      action: "deleted",
      entityType: "project",
      entityId: projectId,
    });

    res.status(204).send();
  }
);

export default router;
