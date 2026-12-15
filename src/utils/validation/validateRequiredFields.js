export const hasEmptyFields = (...rest) => {
  return rest.some((field) => {
    return (
      field === undefined ||
      field === null ||
      (typeof field === "string" && field.trim() === "")
    );
  });
};
