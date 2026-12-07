import { Router } from "express";
import { prisma } from "./config/prisma.js";
import { aiRouter } from "./modules/ai/ai.routes.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { dashboardRouter } from "./modules/dashboard/dashboard.routes.js";
import { habitsRouter } from "./modules/habits/habits.routes.js";

export const router = Router();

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

router.use("/auth", authRouter);
router.use("/habits", habitsRouter);
router.use("/dashboard", dashboardRouter);
router.use("/ai", aiRouter);
