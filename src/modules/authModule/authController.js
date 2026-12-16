import { Router } from "express";
import {
  signup,
  login,
  refresh,
  logout,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  changePassword,
  deleteAccount,
} from "./authServices.js";
import { authentication } from "../../middlewares/auth.middleware.js";
import { rateLimit } from "../../middlewares/rateLimit.middleware.js";

const router = Router();

router.post("/signup", async (req, res, next) => {
  try {
    const data = await signup(req.body);
    return res.status(201).json({
      success: true,
      message: "User created successfully",
      data,
    });
  } catch (err) {
    next(err);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const data = await login(req.body);
    return res.status(200).json({
      success: true,
      message: "Logged in successfully",
      data,
    });
  } catch (err) {
    next(err);
  }
});

router.post("/refresh", async (req, res, next) => {
  try {
    const data = await refresh(req.body);
    return res.status(200).json({
      success: true,
      message: "Token refreshed successfully",
      data,
    });
  } catch (err) {
    next(err);
  }
});

router.post("/logout", authentication, async (req, res, next) => {
  try {
    await logout({ ...req.body, userId: req.user._id });
    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
      data: {},
    });
  } catch (err) {
    next(err);
  }
});

router.post("/verify-email", async (req, res, next) => {
  try {
    const data = await verifyEmail(req.body);
    return res.status(200).json({
      success: true,
      message: "Email verified successfully",
      data,
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  "/resend-verification",
  rateLimit({ windowMs: 15 * 60 * 1000, max: 5 }),
  async (req, res, next) => {
    try {
      const data = await resendVerification(req.body);
      return res.status(200).json({
        success: true,
        message: "Verification code sent",
        data,
      });
    } catch (err) {
      next(err);
    }
  },
);

router.post("/forgot-password", async (req, res, next) => {
  try {
    await forgotPassword(req.body);
    return res.status(200).json({
      success: true,
      message: "If the email exists, a reset code has been sent",
      data: {},
    });
  } catch (err) {
    next(err);
  }
});

router.post("/reset-password", async (req, res, next) => {
  try {
    await resetPassword(req.body);
    return res.status(200).json({
      success: true,
      message: "Password reset successfully",
      data: {},
    });
  } catch (err) {
    next(err);
  }
});

router.patch("/change-password", authentication, async (req, res, next) => {
  try {
    await changePassword({ ...req.body, userId: req.user._id });
    return res.status(200).json({
      success: true,
      message: "Password changed successfully",
      data: {},
    });
  } catch (err) {
    next(err);
  }
});

router.delete("/delete-account", authentication, async (req, res, next) => {
  try {
    await deleteAccount({ ...req.body, userId: req.user._id });
    return res.status(200).json({
      success: true,
      message: "Account deleted successfully",
      data: {},
    });
  } catch (err) {
    next(err);
  }
});

export default router;