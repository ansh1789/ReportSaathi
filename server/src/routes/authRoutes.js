import { Router } from "express";
import {
  demoLogin,
  getMe,
  login,
  logout,
  register,
  updatePreferences,
} from "../controllers/authController.js";
import { requireAuth } from "../middleware/authMiddleware.js";
import { authLimiter, demoLoginLimiter } from "../middleware/rateLimiters.js";

const router = Router();

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/demo-login", demoLoginLimiter, demoLogin);
router.get("/me", requireAuth, getMe);
router.patch("/preferences", requireAuth, updatePreferences);
router.post("/logout", requireAuth, logout);

export default router;
