import { prisma } from "./db.js";

/** Log tenant-scoped activity for the activity feed. */
export async function logActivity(params: {
  tenantId: string;
  userId: string;
  action: string;
  entityType: string;
  entityId: string;
}): Promise<void> {
  await prisma.activityLog.create({
    data: {
      tenantId: params.tenantId,
      userId: params.userId,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
    },
  });
}
