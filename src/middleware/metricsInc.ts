import { NextFunction, Request, Response } from "express";
import { config } from "../config.js";

export function middlewareMetricsInc(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  if (req.url.startsWith("/app") || req.url === "/api") {
    config.api.fileserverHits += 1;
  }
  next();
}
