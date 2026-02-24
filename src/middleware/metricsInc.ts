import { NextFunction, Request, Response } from "express";
import { API_CONFIG } from "../config.js";

export function middlewareMetricsInc(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  if (req.url.startsWith("/app") || req.url === "/api") {
    API_CONFIG.fileserverHits += 1;
  }
  next();
}
