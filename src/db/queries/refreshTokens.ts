import { NewRefreshToken, refreshTokens, users } from "../schema.js";
import { db } from "../index.js";
import { eq } from "drizzle-orm";
import { UnauthorizedError } from "../../errors.js";

export async function createRefreshToken(token: NewRefreshToken) {
  const [result] = await db.insert(refreshTokens).values(token).returning();
  return result;
}

export async function getUserFromRefreshToken(token: string) {
  const [record] = await db
    .select()
    .from(refreshTokens)
    .where(eq(refreshTokens.token, token));

  if (!record || record.expiresAt < new Date() || record.revokedAt !== null) {
    throw new UnauthorizedError("Invalid or expired refresh token");
  }

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, record.userId));

  return user;
}

export async function revokeRefreshToken(token: string) {
  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(eq(refreshTokens.token, token));
}
