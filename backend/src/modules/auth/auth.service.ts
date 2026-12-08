import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import type { RegisterInput } from "./auth.schema.js";

const BCRYPT_ROUNDS = 10;
const JWT_EXPIRES_IN = "7d";

export type PublicUser = {
  id: string;
  name: string;
  email: string | null;
  globalRole: string;
  timezone: string;
};

export class AuthError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

function signToken(user: { id: string; globalRole: string }): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not configured");
  return jwt.sign({ sub: user.id, role: user.globalRole }, secret, { expiresIn: JWT_EXPIRES_IN });
}

export async function registerUser(
  input: RegisterInput,
): Promise<{ user: PublicUser; token: string }> {
  const existing = await prisma.user.findFirst({
    where: { email: { equals: input.email, mode: "insensitive" } },
    select: { id: true },
  });
  if (existing) {
    throw new AuthError(409, "EMAIL_TAKEN", "An account with this email already exists.");
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

  try {
    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
        timezone: input.timezone,
      },
      select: { id: true, name: true, email: true, globalRole: true, timezone: true },
    });
    return { user, token: signToken(user) };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new AuthError(409, "EMAIL_TAKEN", "An account with this email already exists.");
    }
    throw err;
  }
}
