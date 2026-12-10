import type { NextFunction, Request, Response } from "express";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateUuidParam(...paramNames: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    for (const name of paramNames) {
      const value = req.params[name];
      if (typeof value !== "string" || !UUID_RE.test(value)) {
        res.status(400).json({
          error: { code: "VALIDATION_ERROR", message: `Invalid parameter: ${name}.` },
        });
        return;
      }
    }
    next();
  };
}
