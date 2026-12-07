import jwt from "jsonwebtoken";
import type { SignOptions } from "jsonwebtoken";
import type { GlobalRole } from "@prisma/client";
import { env } from "../config/env.js";

export interface TokenPayload {
  sub: string;
  role: GlobalRole;
}

export function signAccessToken(payload: TokenPayload): string {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as NonNullable<SignOptions["expiresIn"]>,
  };
  return jwt.sign({ sub: payload.sub, role: payload.role }, env.JWT_SECRET, options);
}

export function verifyAccessToken(token: string): TokenPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET);
  if (typeof decoded === "string" || !decoded.sub) {
    throw new Error("Token invalide");
  }
  return { sub: String(decoded.sub), role: decoded.role as GlobalRole };
}
