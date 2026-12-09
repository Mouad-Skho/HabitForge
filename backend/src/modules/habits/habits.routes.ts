import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import { create, list, getOne, update, remove, pause, resume, archive, restore } from "./habits.controller.js";

export const habitsRouter = Router();

habitsRouter.use(authenticate);
habitsRouter.post("/", create);
habitsRouter.get("/", list);
habitsRouter.get("/:id", getOne);
habitsRouter.patch("/:id", update);
habitsRouter.delete("/:id", remove);
habitsRouter.post("/:id/pause", pause);
habitsRouter.post("/:id/resume", resume);
habitsRouter.post("/:id/archive", archive);
habitsRouter.post("/:id/restore", restore);
