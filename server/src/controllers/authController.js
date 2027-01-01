import bcrypt from "bcrypt";
import User from "../models/User.js";
import { env } from "../config/env.js";
import { signAuthToken } from "../utils/token.js";

const BCRYPT_ROUNDS = 10;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * POST /api/auth/register
 */
export async function register(req, res, next) {
  try {
    const name = String(req.body?.name || "").trim();
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    const preferredLanguage = req.body?.preferredLanguage === "hi" ? "hi" : "en";

    if (name.length < 2) {
      return res.status(400).json({ error: "Name must be at least 2 characters long." });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ error: "Please provide a valid email address." });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters long." });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = await User.create({
      name,
      email,
      passwordHash,
      preferredLanguage,
      isDemo: false,
      lastLoginAt: new Date(),
    });

    const token = signAuthToken(user);
    return res.status(201).json({
      token,
      user: user.toSafeJSON(),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/login
 */
export async function login(req, res, next) {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    const user = await User.findOne({ email }).select("+passwordHash");
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = signAuthToken(user);
    return res.status(200).json({
      token,
      user: user.toSafeJSON(),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/demo-login
 * Securely gated by ENABLE_DEMO_MODE=true; never exposes demo password to the frontend.
 */
export async function demoLogin(_req, res, next) {
  try {
    if (!env.enableDemoMode) {
      return res.status(403).json({
        error: "Demo mode is disabled on this server.",
      });
    }

    const demoUser = await User.findOne({
      email: env.demoUserEmail,
      isDemo: true,
    });

    if (!demoUser) {
      return res.status(404).json({
        error: "Demo account has not been seeded yet. Run: npm run seed:demo inside server/",
      });
    }

    demoUser.lastLoginAt = new Date();
    await demoUser.save();

    const token = signAuthToken(demoUser);
    return res.status(200).json({
      token,
      user: demoUser.toSafeJSON(),
      demoNotice: "Signed into fictional educational demo account.",
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/auth/me
 */
export async function getMe(req, res) {
  return res.status(200).json({ user: req.user.toSafeJSON() });
}

/**
 * PATCH /api/auth/preferences
 */
export async function updatePreferences(req, res, next) {
  try {
    const preferredLanguage = req.body?.preferredLanguage;
    if (preferredLanguage !== "en" && preferredLanguage !== "hi") {
      return res.status(400).json({
        error: "preferredLanguage must be 'en' or 'hi'.",
      });
    }

    req.user.preferredLanguage = preferredLanguage;
    await req.user.save();

    return res.status(200).json({ user: req.user.toSafeJSON() });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/logout
 * Stateless JWT sign-out acknowledgment (client discards stored token).
 */
export async function logout(_req, res) {
  return res.status(200).json({ message: "Signed out successfully." });
}
