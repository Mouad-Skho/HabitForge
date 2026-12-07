import type { RequestHandler } from "express";
import type { GlobalRole } from "@prisma/client";
import { HttpError } from "../lib/http-error.js";

export function requireRole(...roles: GlobalRole[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) {
      next(new HttpError(401, "Authentification requise"));
      return;
    }
    if (!roles.includes(req.user.globalRole)) {
      next(new HttpError(403, "Accès refusé"));
      return;
    }
    next();
  };
}
