import { Router } from "express";
import { prisma } from "./config/prisma.js";

export const router = Router();
router.get("/health", (_req, res) => res.json({ status: "ok" }));
router.get("/health/db", async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ db: "ok" });
});
router.get("/health/ai", async (_req, res) => {
  const r = await fetch(`${process.env.AI_SERVICE_URL}/health`, {
    headers: { "X-API-Key": process.env.AI_SERVICE_KEY ?? "" },
    signal: AbortSignal.timeout(8000),
  });
  res.json({ ai: r.ok ? "ok" : "down" });
});