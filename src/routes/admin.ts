import express, { Request, Response } from "express";
import { API_CONFIG } from "../config.js";

export const adminRouter = express.Router();

function handleMetrics(req: Request, res: Response) {
  res.set("Content-Type", "text/html; charset=utf-8");
  res.send(`<html>
  <body>
    <h1>Welcome, Chirpy Admin</h1>
    <p>Chirpy has been visited ${API_CONFIG.fileserverHits} times!</p>
  </body>
</html>`);
}

function handleResetMetrics(req: Request, res: Response) {
  API_CONFIG.fileserverHits = 0;
  res.set("Content-Type", "text/plain; charset=utf-8");
  res.send("Metrics reset");
}

adminRouter.get("/metrics", handleMetrics);
adminRouter.post("/reset", handleResetMetrics);
