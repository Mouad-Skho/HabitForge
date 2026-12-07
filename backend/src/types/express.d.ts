import type { GlobalRole } from "@prisma/client";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string | null;
        globalRole: GlobalRole;
        timezone: string;
      };
    }
  }
}

export {};
