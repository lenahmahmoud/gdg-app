import bcrypt from "bcrypt";
export const compareHash = async (plainText, hashed) => {
  return bcrypt.compare(plainText, hashed);
};
