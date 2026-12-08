import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../config/prisma.js";

type JwtClaims = { sub: string; role: string };

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Missing bearer token." } });
    return;
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not configured");

  let claims: JwtClaims;
  try {
    claims = jwt.verify(header.slice("Bearer ".length).trim(), secret) as JwtClaims;
  } catch {
    res.status(401).json({ error: { code: "INVALID_TOKEN", message: "Invalid or expired token." } });
    return;
  }

  const user = await prisma.user.findUnique({
    where: { id: claims.sub },
    select: { id: true, email: true, globalRole: true, timezone: true, isActive: true },
  });

  if (!user || !user.isActive) {
    res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Account is not active." } });
    return;
  }

  req.user = {
    id: user.id,
    email: user.email,
    globalRole: user.globalRole,
    timezone: user.timezone,
  };
  next();
}