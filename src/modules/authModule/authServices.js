import UserModel from "../../DB/models/UserModel.js";
import RefreshTokenModel from "../../DB/models/RefreshTokenModel.js";
import DeletedAccountModel from "../../DB/models/DeletedAccountModel.js";
import { accessRole_enum } from "../../utils/enums/userEnums.js";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  getTokenExpiryDate,
} from "../../utils/security/token.js";
import { generateOtp, getOtpExpiry } from "../../utils/security/otp.js";
import { sendEmail } from "../../utils/email/sendEmail.js";
import { hasEmptyFields } from "../../utils/validation/validateRequiredFields.js";
import { validateSignUpFields } from "./validations/signup.validation.js";
import { validateLoginFields } from "./validations/login.validation.js";
import { validateRefreshFields } from "./validations/refresh.validation.js";
import { validateVerifyEmailFields } from "./validations/verifyEmail.validation.js";
import { validateResendVerificationFields } from "./validations/resendVerification.validation.js";
import { validateForgotPasswordFields } from "./validations/forgotPassword.validation.js";
import { validateResetPasswordFields } from "./validations/resetPassword.validation.js";
import { validateChangePasswordFields } from "./validations/changePassword.validation.js";
import { validateDeleteAccountFields } from "./validations/deleteAccount.validation.js";
import { generateHash } from "../../utils/hash/generateHash.js";
import { compareHash } from "../../utils/hash/compareHash.js";
import { OTP_EXPIRES_MINUTES } from "../../../config/configServices.js";

const getRefreshTokenSignature = (refreshToken) => {
  const parts = String(refreshToken).split(".");
  return parts[2] || "";
};

const createAndStoreRefreshToken = async (userId) => {
  const refreshToken = generateRefreshToken({ _id: userId });
  const tokenHash = await generateHash(getRefreshTokenSignature(refreshToken));
  const expiresAt = getTokenExpiryDate(refreshToken);

  await RefreshTokenModel.create({
    userId,
    tokenHash,
    expiresAt,
  });

  return refreshToken;
};

const findStoredRefreshToken = async (userId, refreshToken) => {
  const tokens = await RefreshTokenModel.find({ userId });
  const signature = getRefreshTokenSignature(refreshToken);

  for (const item of tokens) {
    const match = await compareHash(signature, item.tokenHash);
    if (match) {
      return item;
    }
  }

  return null;
};

const buildAuthResponse = async (user) => {
  const accessToken = generateAccessToken({
    _id: user._id,
    role: user.role,
  });
  const refreshToken = await createAndStoreRefreshToken(user._id);

  // Check if user has an active ticket
  let hasTicket = false;
  try {
    const TicketModel = (await import("../../DB/models/TicketModel.js")).default;
    const ticket = await TicketModel.findOne({
      userId: user._id,
      status: "active",
    }).lean();
    hasTicket = !!ticket;
  } catch {
    hasTicket = false;
  }

  return {
    accessToken,
    refreshToken,
    hasTicket,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      fieldOfStudy: user.fieldOfStudy,
      gender: user.gender,
      role: user.role,
      isEmailVerified: !!user.emailVerifiedAt,
    },
  };
};

export const signup = async ({ name, email, password, phone, fieldOfStudy, gender }) => {
  if (hasEmptyFields(name, email, password)) {
    throw new Error("Validation failed", {
      cause: {
        code: "VALIDATION_ERROR",
        status: 400,
        errors: ["name, email and password are required"],
      },
    });
  }

  const errors = validateSignUpFields({ name, email, password, phone, gender });
  if (errors.length > 0) {
    throw new Error("Validation failed", {
      cause: {
        code: "VALIDATION_ERROR",
        status: 400,
        errors,
      },
    });
  }

  const normalizedEmail = email.trim().toLowerCase();

  const existUser = await UserModel.findOne({ email: normalizedEmail });
  if (existUser) {
    throw new Error("This email is already registered", {
      cause: {
        status: 409,
        code: "CONFLICT",
      },
    });
  }

  const hashedPassword = await generateHash(password);
  const otp = generateOtp();
  const otpHash = await generateHash(otp);
  const otpExpiresAt = getOtpExpiry(OTP_EXPIRES_MINUTES);

  const user = await UserModel.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash: hashedPassword,
    phone: phone ? String(phone).trim() : null,
    fieldOfStudy: fieldOfStudy ? String(fieldOfStudy).trim() : null,
    gender: gender || null,
    role: accessRole_enum.user,
    emailVerificationOtpHash: otpHash,
    emailVerificationOtpExpiresAt: otpExpiresAt,
  });

  await sendEmail({
    to: normalizedEmail,
    subject: "Verify your email",
    text: "Your verification code is: " + otp,
  });

  return {
    userId: user._id,
    email: user.email,
    isEmailVerified: false,
  };
};

export const login = async ({ email, password }) => {
  if (hasEmptyFields(email, password)) {
    throw new Error("Validation failed", {
      cause: {
        code: "VALIDATION_ERROR",
        status: 400,
        errors: ["email and password are required"],
      },
    });
  }

  const errors = validateLoginFields({ email, password });
  if (errors.length > 0) {
    throw new Error("Validation failed", {
      cause: {
        code: "VALIDATION_ERROR",
        status: 400,
        errors,
      },
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existUser = await UserModel.findOne({ email: normalizedEmail }).select("+passwordHash");

  if (!existUser || existUser.isDeleted) {
    throw new Error("Invalid email or password", {
      cause: {
        status: 401,
        code: "INVALID_CREDENTIALS",
      },
    });
  }

  if (existUser.isDisabled) {
    throw new Error("Account is disabled", {
      cause: {
        status: 403,
        code: "ACCOUNT_DISABLED",
      },
    });
  }

  const checkPass = await compareHash(password, existUser.passwordHash);
  if (!checkPass) {
    throw new Error("Invalid email or password", {
      cause: {
        status: 401,
        code: "INVALID_CREDENTIALS",
      },
    });
  }

  existUser.lastLoginAt = new Date();
  await existUser.save();

  const data = await buildAuthResponse(existUser);
  return data;
};

export const refresh = async ({ refreshToken }) => {
  if (hasEmptyFields(refreshToken)) {
    throw new Error("Validation failed", {
      cause: {
        code: "VALIDATION_ERROR",
        status: 400,
        errors: ["refreshToken is required"],
      },
    });
  }

  const errors = validateRefreshFields({ refreshToken });
  if (errors.length > 0) {
    throw new Error("Validation failed", {
      cause: {
        code: "VALIDATION_ERROR",
        status: 400,
        errors,
      },
    });
  }

  const decoded = verifyRefreshToken(refreshToken);
  const storedToken = await findStoredRefreshToken(decoded._id, refreshToken);

  if (!storedToken) {
    throw new Error("Invalid refresh token", {
      cause: {
        status: 401,
        code: "INVALID_TOKEN",
      },
    });
  }

  const user = await UserModel.findById(decoded._id);
  if (!user || user.isDeleted) {
    throw new Error("Unauthorized", {
      cause: {
        status: 401,
        code: "UNAUTHORIZED",
      },
    });
  }

  if (user.isDisabled) {
    throw new Error("Account is disabled", {
      cause: {
        status: 403,
        code: "ACCOUNT_DISABLED",
      },
    });
  }

  await RefreshTokenModel.deleteOne({ _id: storedToken._id });

  const newAccessToken = generateAccessToken({
    _id: user._id,
    role: user.role,
  });
  const newRefreshToken = await createAndStoreRefreshToken(user._id);

  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  };
};

export const logout = async ({ refreshToken, userId }) => {
  if (!refreshToken) {
    return;
  }

  const storedToken = await findStoredRefreshToken(userId, refreshToken);
  if (!storedToken) {
    return;
  }

  await RefreshTokenModel.deleteOne({ _id: storedToken._id });
};

export const verifyEmail = async ({ email, otp }) => {
  if (hasEmptyFields(email, otp)) {
    throw new Error("Validation failed", {
      cause: {
        code: "VALIDATION_ERROR",
        status: 400,
        errors: ["email and otp are required"],
      },
    });
  }

  const errors = validateVerifyEmailFields({ email, otp });
  if (errors.length > 0) {
    throw new Error("Validation failed", {
      cause: {
        code: "VALIDATION_ERROR",
        status: 400,
        errors,
      },
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await UserModel.findOne({ email: normalizedEmail }).select(
    "+emailVerificationOtpHash +emailVerificationOtpExpiresAt",
  );

  if (!user || user.isDeleted) {
    throw new Error("Invalid OTP", {
      cause: {
        status: 400,
        code: "INVALID_OTP",
      },
    });
  }

  if (user.emailVerifiedAt) {
    return { email: user.email, isEmailVerified: true };
  }

  if (!user.emailVerificationOtpHash || !user.emailVerificationOtpExpiresAt) {
    throw new Error("Invalid OTP", {
      cause: {
        status: 400,
        code: "INVALID_OTP",
      },
    });
  }

  if (user.emailVerificationOtpExpiresAt.getTime() < Date.now()) {
    throw new Error("OTP expired", {
      cause: {
        status: 400,
        code: "OTP_EXPIRED",
      },
    });
  }

  const isOtpValid = await compareHash(String(otp).trim(), user.emailVerificationOtpHash);
  if (!isOtpValid) {
    throw new Error("Invalid OTP", {
      cause: {
        status: 400,
        code: "INVALID_OTP",
      },
    });
  }

  user.emailVerifiedAt = new Date();
  user.emailVerificationOtpHash = null;
  user.emailVerificationOtpExpiresAt = null;
  await user.save();

  // Auto-provision Student + Enrollment + Ticket if email is in HR paid sheet
  let hasTicket = false;
  try {
    const { claimEligibilityForUser } = await import(
      "../../utils/provisioning/autoProvision.js"
    );
    const provisionResult = await claimEligibilityForUser(user);
    hasTicket = !!provisionResult?.ticket;
  } catch (err) {
    console.error("HR eligibility claim failed:", err.message);
  }

  return {
    email: user.email,
    isEmailVerified: true,
    hasTicket,
  };
};

export const resendVerification = async ({ email }) => {
  if (hasEmptyFields(email)) {
    throw new Error("Validation failed", {
      cause: {
        code: "VALIDATION_ERROR",
        status: 400,
        errors: ["email is required"],
      },
    });
  }

  const errors = validateResendVerificationFields({ email });
  if (errors.length > 0) {
    throw new Error("Validation failed", {
      cause: {
        code: "VALIDATION_ERROR",
        status: 400,
        errors,
      },
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await UserModel.findOne({ email: normalizedEmail });

  if (!user || user.isDeleted) {
    throw new Error("User not found", {
      cause: {
        status: 404,
        code: "NOT_FOUND",
      },
    });
  }

  if (user.emailVerifiedAt) {
    throw new Error("Email is already verified", {
      cause: {
        status: 400,
        code: "EMAIL_ALREADY_VERIFIED",
      },
    });
  }

  const otp = generateOtp();
  user.emailVerificationOtpHash = await generateHash(otp);
  user.emailVerificationOtpExpiresAt = getOtpExpiry(OTP_EXPIRES_MINUTES);
  await user.save();

  await sendEmail({
    to: normalizedEmail,
    subject: "Verify your email",
    text: "Your verification code is: " + otp,
  });

  return { email: user.email };
};

export const forgotPassword = async ({ email }) => {
  if (hasEmptyFields(email)) {
    throw new Error("Validation failed", {
      cause: {
        code: "VALIDATION_ERROR",
        status: 400,
        errors: ["email is required"],
      },
    });
  }

  const errors = validateForgotPasswordFields({ email });
  if (errors.length > 0) {
    throw new Error("Validation failed", {
      cause: {
        code: "VALIDATION_ERROR",
        status: 400,
        errors,
      },
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await UserModel.findOne({ email: normalizedEmail, isDeleted: false });

  if (user) {
    const otp = generateOtp();
    user.passwordResetOtpHash = await generateHash(otp);
    user.passwordResetOtpExpiresAt = getOtpExpiry(OTP_EXPIRES_MINUTES);
    await user.save();

    await sendEmail({
      to: normalizedEmail,
      subject: "Reset your password",
      text: "Your password reset code is: " + otp,
    });
  }

  return {};
};

export const resetPassword = async ({ email, otp, newPassword }) => {
  if (hasEmptyFields(email, otp, newPassword)) {
    throw new Error("Validation failed", {
      cause: {
        code: "VALIDATION_ERROR",
        status: 400,
        errors: ["email, otp and newPassword are required"],
      },
    });
  }

  const errors = validateResetPasswordFields({ email, otp, newPassword });
  if (errors.length > 0) {
    throw new Error("Validation failed", {
      cause: {
        code: "VALIDATION_ERROR",
        status: 400,
        errors,
      },
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await UserModel.findOne({ email: normalizedEmail }).select(
    "+passwordResetOtpHash +passwordResetOtpExpiresAt",
  );

  if (!user || user.isDeleted) {
    throw new Error("Invalid OTP", {
      cause: {
        status: 400,
        code: "INVALID_OTP",
      },
    });
  }

  if (!user.passwordResetOtpHash || !user.passwordResetOtpExpiresAt) {
    throw new Error("Invalid OTP", {
      cause: {
        status: 400,
        code: "INVALID_OTP",
      },
    });
  }

  if (user.passwordResetOtpExpiresAt.getTime() < Date.now()) {
    throw new Error("OTP expired", {
      cause: {
        status: 400,
        code: "OTP_EXPIRED",
      },
    });
  }

  const isOtpValid = await compareHash(String(otp).trim(), user.passwordResetOtpHash);
  if (!isOtpValid) {
    throw new Error("Invalid OTP", {
      cause: {
        status: 400,
        code: "INVALID_OTP",
      },
    });
  }

  user.passwordHash = await generateHash(newPassword);
  user.passwordChangedAt = new Date();
  user.passwordResetOtpHash = null;
  user.passwordResetOtpExpiresAt = null;
  await user.save();

  await RefreshTokenModel.deleteMany({ userId: user._id });

  return {};
};

export const changePassword = async ({ userId, currentPassword, newPassword }) => {
  if (hasEmptyFields(currentPassword, newPassword)) {
    throw new Error("Validation failed", {
      cause: {
        code: "VALIDATION_ERROR",
        status: 400,
        errors: ["currentPassword and newPassword are required"],
      },
    });
  }

  const errors = validateChangePasswordFields({ currentPassword, newPassword });
  if (errors.length > 0) {
    throw new Error("Validation failed", {
      cause: {
        code: "VALIDATION_ERROR",
        status: 400,
        errors,
      },
    });
  }

  const user = await UserModel.findById(userId).select("+passwordHash");
  if (!user || user.isDeleted) {
    throw new Error("Unauthorized", {
      cause: {
        status: 401,
        code: "UNAUTHORIZED",
      },
    });
  }

  const checkPass = await compareHash(currentPassword, user.passwordHash);
  if (!checkPass) {
    throw new Error("Invalid current password", {
      cause: {
        status: 400,
        code: "INVALID_CREDENTIALS",
      },
    });
  }

  user.passwordHash = await generateHash(newPassword);
  user.passwordChangedAt = new Date();
  await user.save();

  await RefreshTokenModel.deleteMany({ userId: user._id });

  return {};
};

export const deleteAccount = async ({ userId, currentPassword }) => {
  if (hasEmptyFields(currentPassword)) {
    throw new Error("Validation failed", {
      cause: {
        code: "VALIDATION_ERROR",
        status: 400,
        errors: ["currentPassword is required"],
      },
    });
  }

  const errors = validateDeleteAccountFields({ currentPassword });
  if (errors.length > 0) {
    throw new Error("Validation failed", {
      cause: {
        code: "VALIDATION_ERROR",
        status: 400,
        errors,
      },
    });
  }

  const user = await UserModel.findById(userId).select("+passwordHash");
  if (!user || user.isDeleted) {
    throw new Error("Unauthorized", {
      cause: {
        status: 401,
        code: "UNAUTHORIZED",
      },
    });
  }

  const checkPass = await compareHash(currentPassword, user.passwordHash);
  if (!checkPass) {
    throw new Error("Invalid current password", {
      cause: {
        status: 400,
        code: "INVALID_CREDENTIALS",
      },
    });
  }

  user.isDeleted = true;
  user.deletedAt = new Date();
  await user.save();

  await DeletedAccountModel.create({
    originalUserId: user._id,
    email: user.email,
    name: user.name,
    role: user.role,
    deletedBy: user._id,
    deletionSource: "self",
    reason: null,
    deletedAt: user.deletedAt,
  });

  await RefreshTokenModel.deleteMany({ userId: user._id });

  return {};
};