import type { Request, Response } from "express";
import { ForbiddenError, NotFoundError } from "../../domain/permissions/access-policy.js";
import { createStarterActionSchema } from "./starter-actions.schema.js";
import * as service from "./starter-actions.service.js";

function sendError(res: Response, err: unknown): void {
  if (err instanceof ForbiddenError || err instanceof NotFoundError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message } });
    return;
  }
  console.error("starter-actions failed", err);
  res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Unexpected error." } });
}

export async function list(req: Request<{ id: string }>, res: Response): Promise<void> {
  try {
    res.status(200).json({ starterActions: await service.listStarterActions(req.user!.id, req.params.id) });
  } catch (err) {
    sendError(res, err);
  }
}

export async function create(req: Request<{ id: string }>, res: Response): Promise<void> {
  const parsed = createStarterActionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid input.", details: parsed.error.issues } });
    return;
  }
  try {
    res.status(201).json({ starterAction: await service.createStarterAction(req.user!.id, req.params.id, parsed.data) });
  } catch (err) {
    sendError(res, err);
  }
}
