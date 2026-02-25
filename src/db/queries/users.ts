import { eq } from "drizzle-orm";
import { db } from "../index.js";
import { NewUser, users } from "../schema.js";
import { checkPasswordHash } from "../../middleware/auth.js";
import { UnauthorizedError } from "../../errors.js";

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

  const { hashedPassword: _, ...userWithoutPassword } = user;
  return userWithoutPassword;
}