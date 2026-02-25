import express, { Request, Response } from "express";
import { config } from "../config.js";
import { deleteAllUsers } from "../db/queries/users.js";
import { ForbiddenError } from "../errors.js";

export const adminRouter = express.Router();

function handleMetrics(req: Request, res: Response) {
  res.set("Content-Type", "text/html; charset=utf-8");
  res.send(`<html>
  <body>
    <h1>Welcome, Chirpy Admin</h1>
    <p>Chirpy has been visited ${config.api.fileserverHits} times!</p>
  </body>
</html>`);
}

async function handleResetMetrics(_req: Request, res: Response) {
  if (config.api.platform !== "dev") {
    throw new ForbiddenError("This endpoint is only available in development");
  }

  await deleteAllUsers();
  config.api.fileserverHits = 0;
  res.set("Content-Type", "text/plain; charset=utf-8");
  res.send("Metrics reset");
}

adminRouter.get("/metrics", handleMetrics);
adminRouter.post("/reset", async (req, res, next) => {
  try {
    await handleResetMetrics(req, res);
  } catch (err) {
    next(err);
  }
});
