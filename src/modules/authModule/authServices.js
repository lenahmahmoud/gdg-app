import { accessRole_enum } from "../../utils/enums/userEnums.js";
import UserModel from "../../DB/models/UserModel.js";
import {
  generateAccessToken,
  generateRefreshToken,
} from "../../utils/security/token.js";
import { hasEmptyFields } from "../../utils/validation/validateRequiredFields.js";
import { validateSignUpFields } from "./validations/signup.validation.js";
import { generateHash } from "../../utils/hash/generateHash.js";
import { compareHash } from "../../utils/hash/compareHash.js";

export const signup = async ({ name, email, password, phone, gender }) => {
  if (hasEmptyFields(name, email, password, phone, gender)) {
    throw new Error("Bad request", {
      cause: {
        code: "VALIDATION_ERROR",
        status: 400,
        errors: ["Fill all the fields "],
      },
    });
  }

  const errors = validateSignUpFields(name, email, password, phone, gender);
  if (errors.length > 0) {
    throw new Error("validation failed", {
      cause: {
        code: "VALIDATION_ERROR",
        status: 400,
        errors,
      },
    });
  }

  const normalizedEmail = email.trim().toLowerCase();

  const existUser = await UserModel.findOne({ email: normalizedEmail });
  if (existUser && !existUser.isDeleted) {
    throw new Error("This email is already registered", {
      cause: {
        status: 409,
        code: "CONFLICT",
      },
    });
  }
  const hashedpassword = await generateHash(password);

  await UserModel.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash: hashedpassword,
    phone: phone ?? null,
    gender: gender ?? null,
    role: accessRole_enum.user,
  });
};

export const login = async ({ email, password }) => {
  if (hasEmptyFields(email, password)) {
    throw new Error("Bad request", {
      cause: {
        code: "VALIDATION_ERROR",
        status: 400,
        errors: ["Fill all the fields "],
      },
    });
  }

  const normalizedEmail = email.trim().toLowerCase();

  const existUser = await UserModel.findOne({ email: normalizedEmail }).select(
    "+passwordHash",
  );

  if (!existUser || existUser.isDeleted) {
    throw new Error("invalid email or password ", {
      cause: {
        status: 401,
        code: "INVALID_CREDENTIALS",
      },
    });
  }

  const checkPass = await compareHash(password, existUser.passwordHash);
  if (!checkPass) {
    throw new Error("invalid email or password ", {
      cause: {
        status: 401,
        code: "INVALID_CREDENTIALS",
      },
    });
  }

  existUser.lastLoginAt = new Date();
  await existUser.save();

  const accessToken = generateAccessToken({
    _id: existUser._id,
    role: existUser.role,
  });
  const refreshToken = generateRefreshToken({ _id: existUser._id });

  return { accessToken, refreshToken };
};