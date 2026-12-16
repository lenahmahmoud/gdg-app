export const validateLoginFields = ({ email, password }) => {
  const errors = [];
  const regexEmail = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;

  if (!email || !regexEmail.test(email.trim().toLowerCase())) {
    errors.push("Invalid email format");
  }

  if (typeof password !== "string" || password.length < 8 || password.length > 64) {
    errors.push("Password must be between 8 and 64 characters");
  }

  return errors;
};