import { Router } from "express";
import { GlobalRole } from "@prisma/client";
import { register, login, me } from "./auth.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import { requireRole } from "../../middleware/role.middleware.js";

export const authRouter = Router();
authRouter.post("/register", register);
authRouter.post("/login", login);
authRouter.get("/me", authenticate, me);
authRouter.get("/admin-check", authenticate, requireRole(GlobalRole.ADMIN), me);
