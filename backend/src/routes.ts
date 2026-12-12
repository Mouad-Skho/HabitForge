import { Router } from "express";
import { prisma } from "./config/prisma.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { habitsRouter } from "./modules/habits/habits.routes.js";
import { categoriesRouter } from "./modules/categories/categories.routes.js";
import { checkInsRouter } from "./modules/checkins/checkins.routes.js";
import { authLimiter } from "./middleware/rate-limit.middleware.js";
export const router = Router();
router.use("/auth", authLimiter, authRouter);
router.use("/habits", habitsRouter);
router.use("/categories", categoriesRouter);
router.use("/checkins", checkInsRouter);
router.get("/health", (_req, res) => res.json({ status: "ok api" }));
router.get("/health/db", async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ db: "ok db" });
});
router.get("/health/ai", async (_req, res) => {
  try {
    const r = await fetch(`${process.env.AI_SERVICE_URL}/health`, {
      headers: { "X-API-Key": process.env.AI_SERVICE_KEY ?? "" },
      signal: AbortSignal.timeout(8000),
    });
    res.json({ ai: r.ok ? "ok" : "down" });
  } catch {
    res.json({ ai: "down" });
  }
});