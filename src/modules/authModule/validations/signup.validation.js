import { gender_enum } from "../../../utils/enums/userEnums.js";
export const validateSignUpFields = (name, email, password, phone, gender) => {
  let errors = [];
  const regexEmail = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;
  const regexPhone = /^01[0125][0-9]{8}$/;

  if (name.length < 2) {
    errors.push("name is too short ");
  }

  if (password.length < 8 || password.length > 20) {
    errors.push("password must be in between 8 & 20 ");
  }
  if (!regexEmail.test(email)) {
    errors.push("invalid email format");
  }
  if (!regexPhone.test(phone)) {
    errors.push("invalid phone format");
  }
  if (!Object.values(gender_enum).includes(gender)) {
    errors.push("invalid gender value");
  }
  return errors
};
