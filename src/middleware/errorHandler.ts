import { NextFunction, Request, Response } from "express";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from "../errors.js";

export function errorMiddleware(
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction,
) {
  if (err instanceof NotFoundError) {
    res.status(404).json({ error: err.message });
    return;
  } else if (err instanceof ValidationError) {
    res.status(400).json({ error: err.message });
    return;
  } else if (err instanceof UnauthorizedError) {
    res.status(401).json({ error: err.message });
    return;
  } else if (err instanceof ForbiddenError) {
    res.status(403).json({ error: err.message });
    return;
  } else if (err instanceof BadRequestError) {
    res.status(400).json({ error: err.message });
    return;
  }
  console.log(err);
  res.status(500).json({ error: "Something went wrong on our end" });
}
