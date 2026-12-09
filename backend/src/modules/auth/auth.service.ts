import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import type { RegisterInput, LoginInput } from "./auth.schema.js";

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


export async function loginUser(
  input: LoginInput,
): Promise<{ user: PublicUser; token: string }> {
  const user = await prisma.user.findFirst({
    where: { email: { equals: input.email, mode: "insensitive" } },
    select: {
      id: true, name: true, email: true, globalRole: true,
      timezone: true, passwordHash: true, isActive: true,
    },
  });

  if (!user || !user.passwordHash || !user.isActive) {
    throw new AuthError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) {
    throw new AuthError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
  }

  const publicUser: PublicUser = {
    id: user.id, name: user.name, email: user.email,
    globalRole: user.globalRole, timezone: user.timezone,
  };
  return { user: publicUser, token: signToken(user) };
}