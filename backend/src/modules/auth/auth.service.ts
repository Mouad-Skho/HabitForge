import type { User } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import { HttpError } from "../../lib/http-error.js";
import { signAccessToken } from "../../lib/jwt.js";
import { hashPassword, verifyPassword } from "../../lib/password.js";
import type { LoginInput, RegisterInput } from "./auth.schema.js";

function publicUser(user: User) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    globalRole: user.globalRole,
    timezone: user.timezone,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

export async function register(input: RegisterInput) {
  const existing = await prisma.user.findFirst({
    where: { email: { equals: input.email, mode: "insensitive" } },
    select: { id: true },
  });
  if (existing) {
    throw new HttpError(409, "Un compte existe déjà avec cet email");
  }

  const passwordHash = await hashPassword(input.password);
  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      timezone: input.timezone,
    },
  });

  const token = signAccessToken({ sub: user.id, role: user.globalRole });
  return { user: publicUser(user), token };
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findFirst({
    where: { email: { equals: input.email, mode: "insensitive" } },
  });
  if (!user || !user.passwordHash || !user.isActive) {
    throw new HttpError(401, "Email ou mot de passe incorrect");
  }

  const valid = await verifyPassword(input.password, user.passwordHash);
  if (!valid) {
    throw new HttpError(401, "Email ou mot de passe incorrect");
  }

  const token = signAccessToken({ sub: user.id, role: user.globalRole });
  return { user: publicUser(user), token };
}

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new HttpError(404, "Utilisateur introuvable");
  }
  return publicUser(user);
}
