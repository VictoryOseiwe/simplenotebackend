import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { User } from "../model/user.model.js";
import crypto from "crypto";
import validator from "validator";

const generateAccessToken = (user) => {
  return jwt.sign(
    { id: user.id, username: user.username, email: user.email },
    process.env.ACCESS_TOKEN_SECRET,
    { expiresIn: "15m" }
  );
};

const generateRefreshToken = (user) => {
  return jwt.sign(
    { id: user.id, username: user.username, email: user.email },
    process.env.REFRESH_TOKEN_SECRET,
    { expiresIn: "7d" }
  );
};

// User Registration
export const register = async (req, res) => {
  try {
    const { username, email, password, firstName, lastName } = req.body;

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    if (!validator.isEmail(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    const hashedPassword = await bcrypt.hash(password, 20);

    const verificationToken = crypto.randomBytes(32).toString("hex");
    const verificationTokenExpires = Date.now() + 3600000; // 1 hour

    await sendVerificationEmail(
      email,
      verificationToken,
      verificationTokenExpires
    );

    const newUser = await User.create({
      username,
      email,
      password: hashedPassword,
      firstName,
      lastName,
      verificationToken,
      verificationTokenExpires,
    });

    // Here you would typically send the verification email containing the token

    res.status(201).json({
      message: "User registered successfully. Please verify your email.",
      user: {
        username: newUser.username,
        email: newUser.email,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
      },
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Registration error", error: error.message });
    console.error("Registration error:", error);
  }
};

// User Login
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(400).json({ message: "Invalid email" });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({ message: "Invalid password" });
    }

    if (!user.isVerified) {
      return res
        .status(403)
        .json({ message: "Please verify your email to login" });
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    // Store refresh token in DB
    const updatedTokens = [...(user.refreshTokens || []), refreshToken];
    user.refreshTokens = updatedTokens;
    await user.save();

    res.status(200).json({
      message: "Login successful",
      accessToken,
      refreshToken,
    });
  } catch (error) {
    res.status(500).json({ message: "Login error", error: error.message });
    console.error("Login error:", error);
  }
};

// Change Password
export const changePassword = async (req, res) => {
  try {
    const { user } = req;
    const { password, newPassword, repeatNewPassword } = req.body;
    if (newPassword !== repeatNewPassword) {
      return res.status(400).json({ message: "New passwords do not match" });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, 20);
    user.password = hashedNewPassword;
    await user.save();

    res.status(200).json({ message: "Password changed successfully" });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Change password error", error: error.message });
    console.error("Change password error:", error);
  }
};

// Password Reset Request
export const requestPasswordReset = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    const userId = user ? user.id : null;

    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetTokenExpires = Date.now() + 3600000; // 1 hour

    user.passwordResetToken = resetToken;
    user.passwordResetExpires = resetTokenExpires;
    await user.save();

    await sendPasswordResetEmail(
      email,
      resetToken,
      resetTokenExpires, // expires in 1 hour
      userId
    );

    res.status(200).json({ message: "Password reset email sent" });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Password reset request error", error: error.message });
    console.error("Password reset request error:", error);
  }
};

// Reset Password
export const resetPassword = async (req, res) => {
  try {
    const { token, userId } = req.query;
    const { newPassword, repeatNewPassword } = req.body;

    if (newPassword !== repeatNewPassword) {
      return res.status(400).json({ message: "New passwords do not match" });
    }

    console.log("Resetting password for userId:", userId, "with token:", token);

    const user = await User.findByPk(userId);
    if (!user) return res.status(400).json({ message: "User not found" });

    let passwordResetToken = await User.findOne({
      where: { passwordResetToken: token },
    });

    if (
      !passwordResetToken ||
      passwordResetToken.passwordResetExpires < Date.now()
    ) {
      return res.status(400).json({ message: "Invalid or expired token" });
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, 20);
    user.password = hashedNewPassword;
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    await user.save();

    res.status(200).json({ message: "Password reset successfully" });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Reset password error", error: error.message });
    console.error("Reset password error:", error);
  }
};

// Logout From a device
export const logOutFromCurrentBrowser = async (req, res) => {
  try {
    const { user } = req;
    const refreshToken = req.cookies?.refreshToken;

    if (!user) return res.status(401).json({ message: "Unauthorized" });

    if (refreshToken) {
      const updatedTokens = (user.refreshTokens || []).filter(
        (token) => token !== refreshToken
      );
      user.refreshTokens = updatedTokens;
      await user.save();
      res.clearCookie("refreshToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
      });
    }
    return res
      .status(200)
      .json({ message: "Logged out successfully from current device" });
  } catch (error) {
    res.status(500).json({ message: "Logout error", error: error.message });
    console.error("Logout error:", error);
  }
};

// Logout From all devices
export const logOutFromAllBrowsers = async (req, res) => {
  try {
    const { user } = req;

    if (!user) return res.status(401).json({ message: "Unauthorized" });

    user.refreshTokens = [];
    await user.save();

    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    });

    return res
      .status(200)
      .json({ message: "Logged out successfully from all devices" });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Logout from all devices error", error: error.message });
    console.error("Logout from all devices error:", error);
  }
};

// Delete User Account
export const deleteUserAccount = async (req, res) => {
  try {
    const { user } = req;

    if (!user) return res.status(401).json({ message: "Unauthorized" });

    const isUser = await User.findByPk(user.id);
    if (!isUser) {
      return res.status(404).json({ message: "User not found" });
    }

    await isUser.destroy();

    res.status(200).json({ message: "User account deleted successfully" });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Delete user account error", error: error.message });
    console.error("Delete user account error:", error);
  }
};

// Send Verification Email
export const verifyEmail = async (req, res) => {
  try {
    const { token } = req.params;

    const user = await User.findOne({ where: { verificationToken: token } });
    if (!user) {
      return res.status(400).json({ message: "Invalid verification token" });
    }

    if (user.verificationTokenExpires < Date.now()) {
      return res
        .status(400)
        .json({ message: "Verification token has expired" });
    }

    user.isVerified = true;
    user.verificationToken = null;
    user.verificationTokenExpires = null;
    await user.save();

    res.status(200).json({ message: "Email verified successfully" });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Email verification error", error: error.message });
    console.error("Email verification error:", error);
  }
};

// get current user details
export const getCurrentUser = async (req, res) => {
  res.status(200).json({ user: req.user });
};

// Update User Profile
export const updateUserProfile = async (req, res) => {
  try {
    const { user } = req;
    const { firstName, lastName, username } = req.body;

    const isUser = await User.findByPk(user.id);
    if (!isUser) {
      return res.status(404).json({ message: "User not found" });
    }

    const updatedData = {
      firstName: firstName,
      lastName: lastName,
      username: username,
    };

    await isUser.save(updatedData);

    res.status(200).json({
      message: "User profile updated successfully",
      user: {
        firstName: updatedData.firstName,
        lastName: updatedData.lastName,
        username: updatedData.username,
      },
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Update user profile error", error: error.message });
    console.error("Update user profile error:", error);
  }
};
