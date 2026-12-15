import { Router } from "express";
import rateLimit from "express-rate-limit";
import { requireAuth } from "../../middleware/auth.js";
import { validateBody } from "../../middleware/validate.js";
import { coachChatSchema, generateStarterActionSchema } from "./ai.schema.js";
import * as aiService from "./ai.service.js";

export const aiRouter = Router();

const coachChatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Trop de messages, réessaie dans quelques minutes." },
});

aiRouter.use(requireAuth);

aiRouter.post("/chat", coachChatLimiter, validateBody(coachChatSchema), async (req, res) => {
  const result = await aiService.chatWithCoach(req.user!.id, req.body);
  res.json(result);
});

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
