import { gender_enum } from "../../../utils/enums/userEnums.js";

export const validateSignUpFields = ({ name, email, password, phone, gender }) => {
  const errors = [];
  const regexEmail = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;
  const regexPhone = /^01[0125][0-9]{8}$/;

  if (!name || name.trim().length < 2) {
    errors.push("Name must be at least 2 characters");
  }

  if (!email || !regexEmail.test(email.trim().toLowerCase())) {
    errors.push("Invalid email format");
  }

  if (typeof password !== "string" || password.length < 8 || password.length > 64) {
    errors.push("Password must be between 8 and 64 characters");
  }

  if (phone !== undefined && phone !== null && String(phone).trim() !== "") {
    if (!regexPhone.test(String(phone).trim())) {
      errors.push("Invalid phone format");
    }
  }

  if (gender !== undefined && gender !== null && String(gender).trim() !== "") {
    if (!Object.values(gender_enum).includes(gender)) {
      errors.push("Invalid gender value");
    }
  }

  return errors;
};
