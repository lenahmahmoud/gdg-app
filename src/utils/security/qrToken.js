import crypto from "crypto";

export const generateQrToken = () => {
  return crypto.randomBytes(32).toString("hex");
};

export const generateTicketCode = () => {
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `BC26-${suffix}`;
};
