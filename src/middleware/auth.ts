
import argon2 from "argon2";
import jwt, { JwtPayload } from "jsonwebtoken";
import { ForbiddenError } from "../errors.js";

export type payload = Pick<JwtPayload, "iss" | "sub" | "iat" | "exp">;

export function makeJWT(userID: string, expiresIn: number, secret: string): string {
  const payload: payload = {
    sub: "chirpy",
    iss: userID,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + expiresIn,
  };

  return jwt.sign({ userID }, secret, { expiresIn });
}

export function validateJWT(tokenString: string, secret: string): string {
    try {
        const decoded = jwt.verify(tokenString, secret) as payload;
        return decoded.iss as string;
    } catch (err) {
        throw new ForbiddenError("Invalid token");
    }
}

export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password);
}

export async function checkPasswordHash(password: string, hash: string): Promise<boolean> {
  return argon2.verify(hash, password);
}