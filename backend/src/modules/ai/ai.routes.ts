import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { validateBody } from "../../middleware/validate.js";
import { generateStarterActionSchema } from "./ai.schema.js";
import * as aiService from "./ai.service.js";

export const aiRouter = Router();

aiRouter.use(requireAuth);

aiRouter.post("/starter-action", validateBody(generateStarterActionSchema), async (req, res) => {
  const starterAction = await aiService.generateStarterAction(req.user!.id, req.body.habitId);
  res.status(201).json({ starterAction });
});

aiRouter.get("/starter-action", async (req, res) => {
  const starterAction = await aiService.getCurrentStarterAction(
    req.user!.id,
    String(req.query.habitId ?? ""),
  );
  res.json({ starterAction });
});

aiRouter.post("/weekly-nudge", async (req, res) => {
  const nudge = await aiService.generateWeeklyNudge(req.user!.id, req.user!.timezone);
  res.status(201).json({ nudge });
});

aiRouter.get("/weekly-nudge/latest", async (req, res) => {
  const nudge = await aiService.getLatestNudge(req.user!.id);
  res.json({ nudge });
});
