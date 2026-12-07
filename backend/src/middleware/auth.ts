import type { RequestHandler } from "express";
import { prisma } from "../config/prisma.js";
import { HttpError } from "../lib/http-error.js";
import { verifyAccessToken } from "../lib/jwt.js";

export const requireAuth: RequestHandler = async (req, _res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      throw new HttpError(401, "Authentification requise");
    }

    const token = header.slice("Bearer ".length);
    const payload = verifyAccessToken(token);

    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || !user.isActive) {
      throw new HttpError(401, "Compte introuvable ou désactivé");
    }

    req.user = {
      id: user.id,
      email: user.email,
      globalRole: user.globalRole,
      timezone: user.timezone,
    };
    next();
  } catch (err) {
    if (err instanceof HttpError) {
      next(err);
      return;
    }
    next(new HttpError(401, "Token invalide ou expiré"));
  }
};
