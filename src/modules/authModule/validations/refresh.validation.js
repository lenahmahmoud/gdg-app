export const validateRefreshFields = ({ refreshToken }) => {
  const errors = [];

  if (!refreshToken || String(refreshToken).trim() === "") {
    errors.push("Refresh token is required");
  }

  return errors;
};