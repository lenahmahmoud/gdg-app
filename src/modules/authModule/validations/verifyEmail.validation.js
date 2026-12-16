export const validateVerifyEmailFields = ({ email, otp }) => {
  const errors = [];
  const regexEmail = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;

  if (!email || !regexEmail.test(email.trim().toLowerCase())) {
    errors.push("Invalid email format");
  }

  if (!otp || String(otp).trim() === "") {
    errors.push("OTP is required");
  }

  return errors;
};