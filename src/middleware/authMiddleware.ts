import { NextFunction, Request, Response } from "express";
import { config } from "../config.js";
import { getBearerToken, validateJWT } from "../lib/auth.js";

export function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const token = getBearerToken(req);
    const userId = validateJWT(token, config.api.jwtSecret);

    res.locals["userId"] = userId;
    next();
  } catch (err) {
    next(err);
  }
}
