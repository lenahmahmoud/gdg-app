import mongoose from "mongoose";
import { track_enum, enrollmentType_enum } from "../../utils/enums/trackEnums.js";

const hrPaidMemberSchema = new mongoose.Schema(
  {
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

    name: {
      type: String,
      required: [true, "Name is required."],
      trim: true,
      minlength: [2, "Name must be at least 2 characters."],
      maxlength: [80, "Name cannot exceed 80 characters."],
    },

    track: {
      type: String,
      required: [true, "Track is required."],
      enum: {
        values: Object.values(track_enum),
        message: "Invalid track value.",
      },
    },

    defaultEnrollmentType: {
      type: String,
      enum: {
        values: Object.values(enrollmentType_enum),
        message: "Invalid enrollment type.",
      },
      default: enrollmentType_enum.both_weeks,
    },

    importedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    claimedByUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    claimedAt: {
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

hrPaidMemberSchema.index({ track: 1 });
hrPaidMemberSchema.index({ claimedByUserId: 1 });

const HrPaidMemberModel =
  mongoose.models.HrPaidMember ||
  mongoose.model("HrPaidMember", hrPaidMemberSchema);

export default HrPaidMemberModel;
