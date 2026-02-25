import express, { Request, Response } from "express";
import { BadRequestError, ForbiddenError, NotFoundError, UnauthorizedError } from "../errors.js";
import {
  createUser,
  loginUser,
  updateUser,
  upgradeUserToChirpyRed,
} from "../db/queries/users.js";
import {
  createChirp,
  deleteChirp,
  getAllChirps,
  getChirpById,
} from "../db/queries/chirps.js";
import { getAPIKey, getBearerToken, hashPassword, makeJWT } from "../lib/auth.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import {
  getUserFromRefreshToken,
  revokeRefreshToken,
} from "../db/queries/refreshTokens.js";
import { config } from "../config.js";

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

async function handleUpdateUser(req: Request, res: Response) {
  const { email, password } = req.body as {
    email?: string;
    password?: string;
  };
  const userId = res.locals["userId"] as string;

  if (!email && !password) {
    throw new BadRequestError(
      "At least one of email or password must be provided",
    );
  }

  const userWithoutPassword = await updateUser(userId, email, password);
  res.status(200).json(userWithoutPassword);
}

async function handleGetChirps(req: Request, res: Response) {
  const { authorId, sort } = req.query as { authorId?: string; sort?: string };
  const chirps = await getAllChirps(authorId);
  if (sort === "desc") {
    chirps.reverse();
  }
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
  const { body } = req.body as { body: string };
  const userId = res.locals["userId"] as string;

  if (!body) {
    throw new BadRequestError("Body is required");
  }

  validateChirpBody(body);

  const cleanedBody = replaceProfaneWords(body);
  const result = await createChirp({ body: cleanedBody, userId });
  res.status(201).json(result);
}

async function handleDeleteChirp(req: Request, res: Response) {
  const chirpId = req.params["chirpId"] as string;
  const userId = res.locals["userId"] as string;

  const chirp = await getChirpById(chirpId);
  if (!chirp) {
    throw new NotFoundError("Chirp not found");
  }

  if (chirp.userId !== userId) {
    throw new ForbiddenError("You are not the author of this chirp");
  }

  await deleteChirp(chirpId);
  res.status(204).send();
}

async function handleLogin(req: Request, res: Response) {
  const { email, password } = req.body as { email: string; password: string };

  if (!email || !password) {
    throw new BadRequestError("Email and password are required");
  }

  const user = await loginUser(email, password);
  res.status(200).json(user);
}

async function handleRefreshToken(req: Request, res: Response) {
  const refreshToken = getBearerToken(req);
  const user = await getUserFromRefreshToken(refreshToken);
  const token = makeJWT(user.id, 3600, config.api.jwtSecret);
  res.status(200).json({ token });
}

async function handleRevokeToken(req: Request, res: Response) {
  const refreshToken = getBearerToken(req);
  await revokeRefreshToken(refreshToken);
  res.status(204).send();
}

async function handlePolkaWebhook(req: Request, res: Response) {
  const apiKey = getAPIKey(req);
  if (apiKey !== config.api.polkaKey) {
    throw new UnauthorizedError("Invalid API key");
  }

  const { event, data } = req.body as {
    event: string;
    data: {
      userId: string;
    };
  };

  if (event !== "user.upgraded") {
    res.status(204).send();
    return;
  }

  await upgradeUserToChirpyRed(data.userId);
  res.status(204).send();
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
apiRouter.put("/users", authMiddleware, wrapAsync(handleUpdateUser));
apiRouter.get("/chirps", wrapAsync(handleGetChirps));
apiRouter.get("/chirps/:id", wrapAsync(handleGetChirpById));
apiRouter.post("/chirps", authMiddleware, wrapAsync(handleCreateChirp));
apiRouter.delete(
  "/chirps/:chirpId",
  authMiddleware,
  wrapAsync(handleDeleteChirp),
);
apiRouter.post("/login", wrapAsync(handleLogin));
apiRouter.post("/refresh", wrapAsync(handleRefreshToken));
apiRouter.post("/revoke", wrapAsync(handleRevokeToken));
apiRouter.post("/polka/webhooks", wrapAsync(handlePolkaWebhook));
