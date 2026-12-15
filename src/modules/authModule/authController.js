import { Router } from "express";
import { signup, login } from "./authServices.js";
const router = Router();

router.post("/signup", async (req, res, next) => {
  try {
    await signup(req.body);
    return res.status(201).json({ success: true, message: "User created successfully" });
  } catch (err) {
    next(err);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const accessToken = await login(req.body);
    return res.status(200).json({
      success: true,
      message: "Logged in successfully",
      data: { accessToken },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
