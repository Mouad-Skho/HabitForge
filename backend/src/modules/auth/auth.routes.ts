import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { authRateLimiter } from "../../middleware/rate-limit.js";
import { validateBody } from "../../middleware/validate.js";
import { loginSchema, registerSchema } from "./auth.schema.js";
import * as authService from "./auth.service.js";

export const authRouter = Router();

authRouter.post(
  "/register",
  authRateLimiter,
  validateBody(registerSchema),
  async (req, res) => {
    const result = await authService.register(req.body);
    res.status(201).json(result);
  },
);

authRouter.post(
  "/login",
  authRateLimiter,
  validateBody(loginSchema),
  async (req, res) => {
    const result = await authService.login(req.body);
    res.json(result);
  },
);

authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await authService.getMe(req.user!.id);
  res.json({ user });
});
