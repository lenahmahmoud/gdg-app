import bcrypt from "bcrypt";
import { SALT } from "../../../config/configServices.js";

export const generateHash = async (plainTxt) => {
  const rounds = Number.isInteger(SALT) && SALT >= 12 ? SALT : 12;
  return bcrypt.hash(plainTxt, rounds);
};
