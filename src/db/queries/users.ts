import { eq } from "drizzle-orm";
import { db } from "../index.js";
import { NewUser, users } from "../schema.js";
import { checkPasswordHash, makeJWT,  } from "../../lib/auth.js";
import { UnauthorizedError } from "../../errors.js";
import { config } from "../../config.js";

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

export async function loginUser(email: string, password: string, expiresInSeconds: number) {
  const [user] = await db.select().from(users).where(eq(users.email, email));

  if (!user || !(await checkPasswordHash(password, user.hashedPassword))) {
    throw new UnauthorizedError("incorrect email or password");
  }

  const jwt = makeJWT(user.id, expiresInSeconds, config.api.jwtSecret);

  const { hashedPassword: _, ...userWithoutPassword } = user;
  return { ...userWithoutPassword, token: jwt };
}