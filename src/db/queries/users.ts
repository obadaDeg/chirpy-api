import { eq } from "drizzle-orm";
import { db } from "../index.js";
import { NewUser, users } from "../schema.js";
import {
  checkPasswordHash,
  hashPassword,
  makeJWT,
  makeRefreshToken,
} from "../../lib/auth.js";
import { NotFoundError, UnauthorizedError } from "../../errors.js";
import { config } from "../../config.js";
import { createRefreshToken } from "./refreshTokens.js";

export async function deleteAllUsers() {
  await db.delete(users);
}

export async function createUser(user: NewUser) {
  const [result] = await db
    .insert(users)
    .values(user)
    .onConflictDoNothing()
    .returning();
  return result;
}

export async function loginUser(email: string, password: string) {
  const [user] = await db.select().from(users).where(eq(users.email, email));

  if (!user || !(await checkPasswordHash(password, user.hashedPassword))) {
    throw new UnauthorizedError("incorrect email or password");
  }

  const jwt = makeJWT(user.id, 3600, config.api.jwtSecret);
  const refreshToken = makeRefreshToken();
  await createRefreshToken({
    token: refreshToken,
    userId: user.id,
    expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), //  60 days
  });

  const { hashedPassword: _, ...userWithoutPassword } = user;
  return { ...userWithoutPassword, token: jwt, refreshToken };
}

export function getUserById(id: string) {
  return db
    .select()
    .from(users)
    .where(eq(users.id, id))
    .then(([user]) => {
      if (!user) {
        return null;
      }
      const { hashedPassword: _, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });
}

export async function updateUser(
  id: string,
  email?: string,
  password?: string,
) {
  const updateData: Partial<NewUser> = {};

  if (email) {
    updateData.email = email;
  }

  if (password) {
    updateData.hashedPassword = await hashPassword(password);
  }

  const [result] = await db
    .update(users)
    .set(updateData)
    .where(eq(users.id, id))
    .returning();

  const { hashedPassword: _, ...userWithoutPassword } = result;
  return userWithoutPassword;
}

export async function upgradeUserToChirpyRed(id: string) {
  if (!id) {
    throw new UnauthorizedError("User ID is required");
  }

  const [user] = await db.select().from(users).where(eq(users.id, id));

  if (!user) {
    throw new NotFoundError("User not found");
  }

  const [result] = await db
    .update(users)
    .set({ isChirpyRed: true })
    .where(eq(users.id, id))
    .returning();

  const { hashedPassword: _, ...userWithoutPassword } = result;
  return userWithoutPassword;
}
