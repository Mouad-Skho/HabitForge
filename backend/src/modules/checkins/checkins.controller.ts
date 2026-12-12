import type { Request, Response } from "express";
import { ForbiddenError, NotFoundError } from "../../domain/permissions/access-policy.js";
import { ConflictError } from "./checkins.service.js";
import { createCheckInSchema, updateCheckInSchema } from "./checkins.schema.js";
import * as service from "./checkins.service.js";

function sendError(res: Response, err: unknown): void {
  if (err instanceof ForbiddenError || err instanceof NotFoundError || err instanceof ConflictError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message } });
    return;
  }
  console.error("checkins failed", err);
  res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Unexpected error." } });
}

export async function list(req: Request<{ id: string }>, res: Response): Promise<void> {
  try {
    res.status(200).json({ checkIns: await service.listCheckIns(req.user!.id, req.params.id) });
  } catch (err) {
    sendError(res, err);
  }
}

export async function create(req: Request, res: Response): Promise<void> {
  const parsed = createCheckInSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid input.", details: parsed.error.issues } });
    return;
  }
  const { habitId, ...data } = parsed.data;
  try {
    res.status(201).json({ checkIn: await service.createCheckIn(req.user!.id, habitId, data) });
  } catch (err) {
    sendError(res, err);
  }
}

export async function update(
  req: Request<{ id: string }>,
  res: Response,
): Promise<void> {
  const parsed = updateCheckInSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid input.", details: parsed.error.issues } });
    return;
  }
  try {
    res.status(200).json({
      checkIn: await service.updateCheckIn(req.user!.id, req.params.id, parsed.data),
    });
  } catch (err) {
    sendError(res, err);
  }
}
