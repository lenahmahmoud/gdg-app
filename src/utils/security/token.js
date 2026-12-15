import jwt from "jsonwebtoken";
import { TOKEN_SECRET_KEY ,REFRESH_TOKEN_EXPIRES_IN, REFRESH_TOKEN_SECRET_KEY ,ACCESS_TOKEN_EXPIRES_IN } from "../../../config/configServices.js";

export const generateAccessToken = (payload) =>
  jwt.sign(payload, TOKEN_SECRET_KEY, {
    expiresIn: ACCESS_TOKEN_EXPIRES_IN || "15m",
  });

export const generateRefreshToken = (payload) =>
  jwt.sign(payload, REFRESH_TOKEN_SECRET_KEY, {
    expiresIn: REFRESH_TOKEN_EXPIRES_IN || "7d",
  });

export const verifyAccessToken = (token) => {
  if (!token) {
    throw new Error("Unauthorized", {
      cause: { status: 401, code: "TOKEN_REQUIRED" },
    });
  }
  return jwt.verify(token, TOKEN_SECRET_KEY);
};

export const verifyRefreshToken = (token) => {
  if (!token) {
    throw new Error("Unauthorized", {
      cause: { status: 401, code: "TOKEN_REQUIRED" },
    });
  }
  return jwt.verify(token, REFRESH_TOKEN_SECRET_KEY);
};