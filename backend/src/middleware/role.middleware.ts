import type { NextFunction, Request, Response } from "express";
import type { GlobalRole } from "@prisma/client";

export function requireRole(...roles: GlobalRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated." } });
      return;
    }
    if (!roles.includes(req.user.globalRole)) {
      res.status(403).json({ error: { code: "FORBIDDEN", message: "Insufficient role." } });
      return;
    }
    next();
  };
}
