import mongoose from "mongoose";
import { track_enum } from "../../utils/enums/trackEnums.js";

const studentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      sparse: true,
      unique: true,
    },

    hrPaidMemberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "HrPaidMember",
      default: null,
    },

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
      default: "",
    },

    track: {
      type: String,
      required: [true, "Track is required."],
      enum: {
        values: Object.values(track_enum),
        message: "Invalid track value.",
      },
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },

    deletedAt: {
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

studentSchema.index({ track: 1, isDeleted: 1 });
studentSchema.index({ name: "text", email: "text" });

const StudentModel =
  mongoose.models.Student || mongoose.model("Student", studentSchema);

export default StudentModel;
