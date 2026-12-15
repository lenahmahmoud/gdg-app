import { Router } from "express";
import { signup, login } from "./authServices.js";

const router = Router();

router.post("/signup", async (req, res, next) => {
  try {
    await signup(req, res, next);
    return res.json({message : "User created successfully"})

  } catch (err) {
    next(err);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const accessToken = await login(req , res , next )
    return res.json({message:" login successfully " , accessToken})
  } catch (err) {
    next(err);
  }
});

export default router;