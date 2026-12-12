import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import { validateUuidParam } from "../../middleware/validate-params.middleware.js";
import { list, create, update } from "./checkins.controller.js";

export const checkInsRouter = Router();

checkInsRouter.use(authenticate);
checkInsRouter.post("/", create);
checkInsRouter.patch("/:id", validateUuidParam("id"), update);

export const habitCheckInsRouter = Router({ mergeParams: true });

habitCheckInsRouter.get("/", list);
