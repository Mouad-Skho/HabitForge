import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import { list } from "./categories.controller.js";

export const categoriesRouter = Router();

categoriesRouter.get("/", authenticate, list);
