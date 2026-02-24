import express, { NextFunction, Request, Response } from "express";
import { API_CONFIG } from "./config.js";

const app = express();
const apiRouter = express.Router();
const adminRouter = express.Router();
const PORT = 8080;

function middlewareLogResponses(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  res.on("finish", () => {
    if (res.statusCode >= 400) {
      console.log(
        `[NON-OK] ${req.method} ${req.url} - Status: ${res.statusCode}`,
      );
    }
  });
  next();
}

function middlewareMetricsInc(req: Request, res: Response, next: NextFunction) {
  if (req.url.startsWith("/app") || req.url === "/api") {
    API_CONFIG.fileserverHits += 1;
  }
  next();
}

function handlerReadiness(req: Request, res: Response) {
  res.set("Content-Type", "text/plain; charset=utf-8");
  res.send("OK");
}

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

function handleValidateChirp(req: Request, res: Response) {
  const { body } = req.body as { body: string };

  if (!body) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  if (body.length > 140) {
    // res.status(400).json({ error: "Chirp is too long" });
    // return;
    throw new BadRequestError("Chirp is too long. Max length is 140");
  }

  if (body.length === 0) {
    res.status(400).json({ error: "Chirp cannot be empty" });
    return;
  }

  const cleanedBody = replaceProfneWords(body);

  res.status(200).json({ cleanedBody });
}

function replaceProfneWords(text: string): string {
  const profaneWords = ["kerfuffle", "sharbert", "fornax"];
  let cleanedText = text;

  for (const word of profaneWords) {
    const regex = new RegExp(`\\b${word}\\b`, "gi");
    cleanedText = cleanedText.replace(regex, "****");
  }

  return cleanedText;
}

function errorMiddleware(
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

class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotFoundError";
  }
}

class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

class InternalServerError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InternalServerError";
  }
}

class UnauthorizedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnauthorizedError";
  }
}

class ForbiddenError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ForbiddenError";
  }
}

class BadRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BadRequestError";
  }
}

app.use(middlewareLogResponses);
app.use(middlewareMetricsInc);
app.use(express.json());
app.use("/app", express.static("./src/app"));

apiRouter.get("/healthz", handlerReadiness);
apiRouter.post("/validate_chirp", async (req, res, next) => {
  try {
    await handleValidateChirp(req, res);
  } catch (err) {
    next(err);
  }
});

// alternatively and more readable

// apiRouter.post("/validate_chirp", (req, res, next) => {
//   Promise.resolve(handleValidateChirp(req, res)).catch(next);
// });

adminRouter.get("/metrics", handleMetrics);
adminRouter.post("/reset", handleResetMetrics);

app.use("/api", apiRouter);
app.use("/admin", adminRouter);

app.use(errorMiddleware);

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
