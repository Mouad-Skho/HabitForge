import { Router } from "express";
import { list, create } from "./starter-actions.controller.js";

export const starterActionsRouter = Router({ mergeParams: true });

starterActionsRouter.get("/", list);
starterActionsRouter.post("/", create);
