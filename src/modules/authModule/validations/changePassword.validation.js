export const validateChangePasswordFields = ({ currentPassword, newPassword }) => {
  const errors = [];

  if (typeof currentPassword !== "string" || currentPassword.length < 8 || currentPassword.length > 64) {
    errors.push("Current password must be between 8 and 64 characters");
  }

  if (typeof newPassword !== "string" || newPassword.length < 8 || newPassword.length > 64) {
    errors.push("New password must be between 8 and 64 characters");
  }

  return errors;
};