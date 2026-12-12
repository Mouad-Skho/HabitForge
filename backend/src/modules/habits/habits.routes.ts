import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import { validateUuidParam } from "../../middleware/validate-params.middleware.js";
import { starterActionsRouter } from "../starter-actions/starter-actions.routes.js";
import { habitCheckInsRouter } from "../checkins/checkins.routes.js";
import { create, list, getOne, update, remove, pause, resume, archive, restore } from "./habits.controller.js";

export const habitsRouter = Router();

habitsRouter.use(authenticate);
habitsRouter.use("/:id/starter-actions", validateUuidParam("id"), starterActionsRouter);
habitsRouter.use("/:id/checkins", validateUuidParam("id"), habitCheckInsRouter);
habitsRouter.post("/", create);
habitsRouter.get("/", list);
habitsRouter.get("/:id", validateUuidParam("id"), getOne);
habitsRouter.patch("/:id", validateUuidParam("id"), update);
habitsRouter.delete("/:id", validateUuidParam("id"), remove);
habitsRouter.post("/:id/pause", validateUuidParam("id"), pause);
habitsRouter.post("/:id/resume", validateUuidParam("id"), resume);
habitsRouter.post("/:id/archive", validateUuidParam("id"), archive);
habitsRouter.post("/:id/restore", validateUuidParam("id"), restore);
