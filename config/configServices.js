import { resolve } from "node:path";
import { config } from "dotenv";
if (process.env.ENV_MODE !== "production") {
  config({ path: resolve("./config/.env") });
}
export const PORT = parseInt(process.env.PORT);
export const DB_URI = process.env.DB_URI;
export const TOKEN_SECRET_KEY = process.env.TOKEN_SECRET_KEY;
export const ACCESS_TOKEN_EXPIRES_IN = process.env.ACCESS_TOKEN_EXPIRES_IN;
export const REFRESH_TOKEN_SECRET_KEY = process.env.REFRESH_TOKEN_SECRET_KEY;
export const REFRESH_TOKEN_EXPIRES_IN = process.env.REFRESH_TOKEN_EXPIRES_IN;
export const SALT = parseInt(process.env.SALT);
export const EMAIL_HOST = process.env.EMAIL_HOST;
export const EMAIL_PORT = parseInt(process.env.EMAIL_PORT);
export const EMAIL_USER = process.env.EMAIL_USER;
export const EMAIL_PASS = process.env.EMAIL_PASS;
export const EMAIL_FROM = process.env.EMAIL_FROM;
export const OTP_EXPIRES_MINUTES = parseInt(process.env.OTP_EXPIRES_MINUTES);
