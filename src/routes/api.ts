import express, { Request, Response } from "express";
import { BadRequestError, NotFoundError } from "../errors.js";
import { createUser, loginUser } from "../db/queries/users.js";
import { createChirp, getAllChirps, getChirpById } from "../db/queries/chirps.js";
import { hashPassword } from "../lib/auth.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

export const apiRouter = express.Router();

function replaceProfaneWords(text: string): string {
  const profaneWords = ["kerfuffle", "sharbert", "fornax"];
  let cleanedText = text;

  for (const word of profaneWords) {
    const regex = new RegExp(`\\b${word}\\b`, "gi");
    cleanedText = cleanedText.replace(regex, "****");
  }

  return cleanedText;
}

function validateChirpBody(body: string) {
  if (body.length > 140) {
    throw new BadRequestError("Chirp is too long. Max length is 140");
  }
  if (body.length === 0) {
    throw new BadRequestError("Chirp cannot be empty");
  }
}

function handlerReadiness(req: Request, res: Response) {
  res.set("Content-Type", "text/plain; charset=utf-8");
  res.send("OK");
}

async function handleCreateUser(req: Request, res: Response) {
  const { email, password } = req.body as { email: string; password: string };

  if (!email || !password) {
    throw new BadRequestError("Email and password are required");
  }

  const hashedPassword = await hashPassword(password);

  const result = await createUser({ email, hashedPassword });
  const { hashedPassword: _, ...userWithoutPassword } = result;
  res.status(201).json(userWithoutPassword);
}

async function handleGetChirps(_req: Request, res: Response) {
  const chirps = await getAllChirps();
  res.status(200).json(chirps);
}

async function handleGetChirpById(req: Request, res: Response) {
  const id = req.params["id"] as string;
  const chirp = await getChirpById(id);

  if (!chirp) {
    throw new NotFoundError("Chirp not found");
  }

  res.status(200).json(chirp);
}

async function handleCreateChirp(req: Request, res: Response) {
  const { body, userId } = req.body as { body: string; userId: string };

  if (!body || !userId) {
    throw new BadRequestError("Body and userId are required");
  }



  validateChirpBody(body);

  const cleanedBody = replaceProfaneWords(body);
  const result = await createChirp({ body: cleanedBody, userId });
  res.status(201).json(result);
}

async function handleLogin(req: Request, res: Response) {
  const { email, password, expiresInSeconds = 3600 } = req.body as { email: string; password: string, expiresInSeconds?: number };

  if (!email || !password) {
    throw new BadRequestError("Email and password are required");
  }

  const cappedExpiry = Math.min(expiresInSeconds, 3600);
  const user = await loginUser(email, password, cappedExpiry);
  res.status(200).json(user);
  
}

function wrapAsync(fn: (req: Request, res: Response) => Promise<void>) {
  return async (req: Request, res: Response, next: (err?: unknown) => void) => {
    try {
      await fn(req, res);
    } catch (err) {
      next(err);
    }
  };
}

apiRouter.get("/healthz", handlerReadiness);
apiRouter.post("/users", wrapAsync(handleCreateUser));
apiRouter.get("/chirps", wrapAsync(handleGetChirps));
apiRouter.get("/chirps/:id", wrapAsync(handleGetChirpById));
apiRouter.post("/chirps", authMiddleware, wrapAsync(handleCreateChirp));
apiRouter.post("/login", wrapAsync(handleLogin));