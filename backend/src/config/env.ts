import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL est requis"),
  JWT_SECRET: z.string().min(16, "JWT_SECRET doit faire au moins 16 caractères"),
  JWT_EXPIRES_IN: z.string().default("7d"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    "Configuration d'environnement invalide :",
    parsed.error.flatten().fieldErrors,
  );
  throw new Error("Variables d'environnement invalides (voir .env.example)");
}

export const env = parsed.data;
