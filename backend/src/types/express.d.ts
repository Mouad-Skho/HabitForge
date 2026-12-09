import type { GlobalRole } from "@prisma/client";

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; globalRole: GlobalRole };
    }
  }
}

export {};