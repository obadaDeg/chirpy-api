import express, { Request, Response } from "express";
import { BadRequestError } from "../errors.js";

export const apiRouter = express.Router();

function handlerReadiness(req: Request, res: Response) {
  res.set("Content-Type", "text/plain; charset=utf-8");
  res.send("OK");
}

function replaceProfaneWords(text: string): string {
  const profaneWords = ["kerfuffle", "sharbert", "fornax"];
  let cleanedText = text;

  for (const word of profaneWords) {
    const regex = new RegExp(`\\b${word}\\b`, "gi");
    cleanedText = cleanedText.replace(regex, "****");
  }

  return cleanedText;
}

function handleValidateChirp(req: Request, res: Response) {
  const { body } = req.body as { body: string };

  if (!body) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  if (body.length > 140) {
    throw new BadRequestError("Chirp is too long. Max length is 140");
  }

  if (body.length === 0) {
    res.status(400).json({ error: "Chirp cannot be empty" });
    return;
  }

  const cleanedBody = replaceProfaneWords(body);
  res.status(200).json({ cleanedBody });
}

apiRouter.get("/healthz", handlerReadiness);
apiRouter.post("/validate_chirp", async (req, res, next) => {
  try {
    await handleValidateChirp(req, res);
  } catch (err) {
    next(err);
  }
});
