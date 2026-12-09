import type { Request, Response } from "express";
import { ForbiddenError, NotFoundError } from "../../domain/permissions/access-policy.js";
import { InvalidTransitionError, type HabitTransition } from "../../domain/habits/habit-state-machine.js";
import { createHabitSchema, updateHabitSchema, listHabitsQuerySchema } from "./habit.schema.js";
import * as service from "./habits.service.js";

function sendError(res: Response, err: unknown): void {
  if (err instanceof ForbiddenError || err instanceof NotFoundError || err instanceof InvalidTransitionError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message } });
    return;
  }
  console.error("habits failed", err);
  res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Unexpected error." } });
}

export async function create(req: Request, res: Response): Promise<void> {
  const parsed = createHabitSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid input.", details: parsed.error.issues } });
    return;
  }
  try {
    res.status(201).json({ habit: await service.createHabit(req.user!.id, parsed.data) });
  } catch (err) {
    sendError(res, err);
  }
}

export async function list(req: Request, res: Response): Promise<void> {
  const parsed = listHabitsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid query.", details: parsed.error.issues } });
    return;
  }
  try {
    res.status(200).json({ habits: await service.listHabits(req.user!.id, parsed.data) });
  } catch (err) {
    sendError(res, err);
  }
}

export async function getOne(req: Request<{ id: string }>, res: Response): Promise<void> {
  try {
    res.status(200).json({ habit: await service.getHabit(req.user!.id, req.params.id) });
  } catch (err) {
    sendError(res, err);
  }
}

export async function update(req: Request<{ id: string }>, res: Response): Promise<void> {
  const parsed = updateHabitSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid input.", details: parsed.error.issues } });
    return;
  }
  try {
    res.status(200).json({ habit: await service.updateHabit(req.user!.id, req.params.id, parsed.data) });
  } catch (err) {
    sendError(res, err);
  }
}

export async function remove(req: Request<{ id: string }>, res: Response): Promise<void> {
  try {
    await service.softDeleteHabit(req.user!.id, req.params.id);
    res.status(204).send();
  } catch (err) {
    sendError(res, err);
  }
}

function transitionHandler(transition: HabitTransition) {
  return async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    try {
      res.status(200).json({ habit: await service.transitionHabit(req.user!.id, req.params.id, transition) });
    } catch (err) {
      sendError(res, err);
    }
  };
}

export const pause = transitionHandler("pause");
export const resume = transitionHandler("resume");
export const archive = transitionHandler("archive");
export const restore = transitionHandler("restore");
