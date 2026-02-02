import type { TenantUser } from "@prisma/client";

declare global {
  namespace Express {
    interface Request {
      userId?: string;
      userEmail?: string;
      tenantId?: string;
      tenantMembership?: TenantUser;
    }
  }
}

export {};
