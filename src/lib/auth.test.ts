import { describe, it, expect, beforeAll } from "vitest";
import { checkPasswordHash, hashPassword, makeJWT, validateJWT } from "./auth";

describe("Password Hashing", () => {
  const password1 = "correctPassword123!";
  const password2 = "anotherPassword456!";

  let hash1: string;
  let hash2: string;

  beforeAll(async () => {
    hash1 = await hashPassword(password1);
    hash2 = await hashPassword(password2);
  });

  it("should return true for the correct password", async () => {
    const result = await checkPasswordHash(password1, hash1);
    expect(result).toBe(true);
  });

  it("should return false for an incorrect password", async () => {
    const result = await checkPasswordHash(password2, hash1);
    expect(result).toBe(false);
  });
});

describe("JWT Functions", () => {
  const userID = "user123";
  const secret = "testSecretKey";
  const expiresIn = 60; // 1 minute

  let token: string;

  beforeAll(() => {
    token = makeJWT(userID, expiresIn, secret);
  });

  it("should validate a valid token and return the user ID", () => {
    const result = validateJWT(token, secret);
    expect(result).toBe(userID);
  });

  it("should throw an error for an invalid token", () => {
    expect(() => validateJWT("invalidToken", secret)).toThrow("Invalid token");
  });

  it("should throw an error for an expired token", () => {
    const expiredToken = makeJWT(userID, -10, secret); // Token that expired 10 seconds ago
    expect(() => validateJWT(expiredToken, secret)).toThrow("Invalid token");
  });

  it("should throw an error for a token signed with wrong secret", () => {
    const wrongSecretToken = makeJWT(userID, expiresIn, "wrongSecret");
    expect(() => validateJWT(wrongSecretToken, secret)).toThrow(
      "Invalid token",
    );
  });
});
