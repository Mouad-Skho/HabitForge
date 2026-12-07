import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { validateBody } from "../../middleware/validate.js";
import { checkInSchema, createHabitSchema, updateHabitSchema } from "./habits.schema.js";
import * as habitsService from "./habits.service.js";

export const habitsRouter = Router();

habitsRouter.use(requireAuth);

habitsRouter.get("/", async (req, res) => {
  const habits = await habitsService.listHabits(req.user!.id);
  res.json({ habits });
});

habitsRouter.post("/", validateBody(createHabitSchema), async (req, res) => {
  const habit = await habitsService.createHabit(req.user!.id, req.body);
  res.status(201).json({ habit });
});

habitsRouter.get("/:id", async (req, res) => {
  const result = await habitsService.getHabit(req.user!.id, String(req.params.id ?? ""));
  res.json(result);
});

habitsRouter.patch("/:id", validateBody(updateHabitSchema), async (req, res) => {
  const habit = await habitsService.updateHabit(req.user!.id, String(req.params.id ?? ""), req.body);
  res.json({ habit });
});

habitsRouter.post("/:id/pause", async (req, res) => {
  const habit = await habitsService.pauseHabit(req.user!.id, String(req.params.id ?? ""));
  res.json({ habit });
});

habitsRouter.post("/:id/resume", async (req, res) => {
  const habit = await habitsService.resumeHabit(req.user!.id, String(req.params.id ?? ""));
  res.json({ habit });
});

habitsRouter.delete("/:id", async (req, res) => {
  const habit = await habitsService.archiveHabit(req.user!.id, String(req.params.id ?? ""));
  res.json({ habit });
});

habitsRouter.post("/:id/check-ins", validateBody(checkInSchema), async (req, res) => {
  const result = await habitsService.checkIn(
    req.user!.id,
    String(req.params.id ?? ""),
    req.body,
    req.user!.timezone,
  );
  res.status(201).json(result);
});
