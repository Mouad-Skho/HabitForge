import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { getSummary } from "./dashboard.service.js";

export const dashboardRouter = Router();

dashboardRouter.use(requireAuth);

dashboardRouter.get("/summary", async (req, res) => {
  const summary = await getSummary(req.user!.id, req.user!.timezone);
  res.json(summary);
});
