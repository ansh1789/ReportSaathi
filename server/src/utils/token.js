import jwt from "jsonwebtoken";
import { env, isJwtConfigured } from "../config/env.js";

export function signAuthToken(user) {
  if (!isJwtConfigured()) {
    const err = new Error("JWT_SECRET is not properly configured on the server.");
    err.statusCode = 500;
    throw err;
  }

  return jwt.sign(
    {
      sub: String(user._id),
      email: user.email,
      isDemo: Boolean(user.isDemo),
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export function verifyAuthToken(token) {
  if (!isJwtConfigured()) {
    const err = new Error("JWT_SECRET is not properly configured on the server.");
    err.statusCode = 500;
    throw err;
  }

  return jwt.verify(token, env.jwtSecret);
}
