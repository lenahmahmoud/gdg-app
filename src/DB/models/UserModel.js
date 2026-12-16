import mongoose from "mongoose";
import { gender_enum, accessRole_enum } from "../../utils/enums/userEnums.js";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required."],
      trim: true,
      minlength: [2, "Name must be at least 2 characters."],
      maxlength: [80, "Name cannot exceed 80 characters."],
    },

    email: {
      type: String,
      required: [true, "Email is required."],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: [254, "Email cannot exceed 254 characters."],
      match: [
        /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/,
        "Please provide a valid email address.",
      ],
    },

    phone: {
      type: String,
      trim: true,
      default: null,
    },

    fieldOfStudy: {
      type: String,
      trim: true,
      default: null,
    },

    gender: {
      type: String,
      enum: {
        values: Object.values(gender_enum),
        message: "Invalid gender value.",
      },
      default: null,
    },

    passwordHash: {
      type: String,
      required: [true, "Password is required."],
      select: false,
    },

    role: {
      type: String,
      enum: {
        values: Object.values(accessRole_enum),
        message: "Invalid user role.",
      },
      default: accessRole_enum.user,
      required: true,
    },

    isDisabled: {
      type: Boolean,
      default: false,
    },

    disabledAt: {
      type: Date,
      default: null,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },

    deletedAt: {
      type: Date,
      default: null,
    },

    emailVerifiedAt: {
      type: Date,
      default: null,
    },

    emailVerificationOtpHash: {
      type: String,
      select: false,
      default: null,
    },

    emailVerificationOtpExpiresAt: {
      type: Date,
      default: null,
    },

    passwordResetOtpHash: {
      type: String,
      select: false,
      default: null,
    },

    passwordResetOtpExpiresAt: {
      type: Date,
      default: null,
    },

    passwordChangedAt: {
      type: Date,
      default: null,
    },

    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    strict: true,
  },
);

userSchema.index({ role: 1, isDeleted: 1 });

const UserModel = mongoose.models.User || mongoose.model("User", userSchema);

export default UserModel;
