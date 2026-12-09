import { rateLimit } from "express-rate-limit";

const errorBody = (message: string) => ({
  error: { code: "RATE_LIMITED", message },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: errorBody("Too many auth attempts. Please try again later."),
});

export const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: errorBody("Too many AI requests. Please slow down."),
});
