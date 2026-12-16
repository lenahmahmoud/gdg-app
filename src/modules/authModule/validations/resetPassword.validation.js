export const validateResetPasswordFields = ({ email, otp, newPassword }) => {
  const errors = [];
  const regexEmail = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;

  if (!email || !regexEmail.test(email.trim().toLowerCase())) {
    errors.push("Invalid email format");
  }

  if (!otp || String(otp).trim() === "") {
    errors.push("OTP is required");
  }

  if (typeof newPassword !== "string" || newPassword.length < 8 || newPassword.length > 64) {
    errors.push("Password must be between 8 and 64 characters");
  }

  return errors;
};