import express from "express";
import {
  changePassword,
  deleteUserAccount,
  getCurrentUser,
  logOutFromAllBrowsers,
  logOutFromCurrentBrowser,
  login,
  register,
  requestPasswordReset,
  resetPassword,
  updateUserProfile,
  verifyEmail,
} from "../controllers/auth.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = express.Router();

// Registration route
router.post("/register", register);

// Login route
router.post("/login", login);

// Logout routes
router.post("/logout", authMiddleware, logOutFromCurrentBrowser);

// Logout from all browsers
router.post("/logoutAll", authMiddleware, logOutFromAllBrowsers);

// Get current user
router.get("/me", authMiddleware, getCurrentUser);

// Update user profile
router.patch("/me", authMiddleware, updateUserProfile);

// Delete user account
router.delete("/me", authMiddleware, deleteUserAccount);

// Change password
router.post("/change-password", authMiddleware, changePassword);

// Request password reset
router.post("/request-password-reset", requestPasswordReset);

// Reset password
router.post("/reset-password", resetPassword);

// Verify email
router.get("/verify-email/:token", verifyEmail);

export default router;
