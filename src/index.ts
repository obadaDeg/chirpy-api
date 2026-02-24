import express, { NextFunction, Request, Response } from "express";
import { API_CONFIG } from "./config.js";

const app = express();
const PORT = 8080;

function middlewareLogResponses(req: Request, res: Response, next: NextFunction) {
  res.on("finish", () => {
    if (res.statusCode >= 400) {
      console.log(`[NON-OK] ${req.method} ${req.url} - Status: ${res.statusCode}`);
    }
  });
  next();
}

function middlewareMetricsInc(req: Request, res: Response, next: NextFunction) {
  if (req.url.startsWith("/app/")) {
    API_CONFIG.fileserverHits += 1;
  }
  next();
}

function handlerReadiness(req: Request, res: Response) {
  res.set("Content-Type", "text/plain; charset=utf-8");
  res.send("OK");
}

function handleMetrics(req: Request, res: Response) {
  res.set("Content-Type", "text/plain; charset=utf-8");
  res.send(`Hits: ${API_CONFIG.fileserverHits}`);
}

function handleResetMetrics(req: Request, res: Response) {
  API_CONFIG.fileserverHits = 0;
  res.set("Content-Type", "text/plain; charset=utf-8");
  res.send("Metrics reset");
}


app.use(middlewareLogResponses);
app.use(middlewareMetricsInc);
app.use("/app", express.static("./src/app"));
app.get("/healthz", handlerReadiness);
app.get("/metrics", handleMetrics);
app.get("/reset", handleResetMetrics);

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
