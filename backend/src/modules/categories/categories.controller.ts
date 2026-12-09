import type { Request, Response } from "express";
import { listCategories } from "./categories.service.js";

export async function list(_req: Request, res: Response): Promise<void> {
  try {
    res.status(200).json({ categories: await listCategories() });
  } catch (err) {
    console.error("listCategories failed", err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Unexpected error." } });
  }
}
