import { asc, eq } from "drizzle-orm";
import { db } from "../index.js";
import { NewChirp, chirps } from "../schema.js";

export async function getAllChirps(authorId?: string) {
  const query = db.select().from(chirps);
  if (authorId) {
    return query.where(eq(chirps.userId, authorId)).orderBy(asc(chirps.createdAt));
  }
  return query.orderBy(asc(chirps.createdAt));
}

export async function getChirpById(id: string) {
  const [result] = await db.select().from(chirps).where(eq(chirps.id, id));
  return result ?? null;
}

export async function createChirp(chirp: NewChirp) {
  const [result] = await db
    .insert(chirps)
    .values(chirp)
    .returning();
  return result;
}

export async function deleteChirp(id: string) {
  await db.delete(chirps).where(eq(chirps.id, id));
}

