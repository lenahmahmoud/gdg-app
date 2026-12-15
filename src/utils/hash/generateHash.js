import bcrypt from "bcrypt";
import { SALT } from "../../../config/configServices.js";
export const generateHash = (plainTxt) => {
  return bcrypt.hashSync(plainTxt, SALT);
};
