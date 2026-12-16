import mongoose from "mongoose";
import {
  track_enum,
  enrollmentType_enum,
  enrollmentStatus_enum,
} from "../../utils/enums/trackEnums.js";

const enrollmentSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      index: true,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    enrollmentType: {
      type: String,
      required: true,
      enum: {
        values: Object.values(enrollmentType_enum),
        message: "Invalid enrollment type.",
      },
    },

    firstTrack: {
      type: String,
      enum: {
        values: [...Object.values(track_enum), null],
        message: "Invalid first track.",
      },
      default: null,
    },

    secondTrack: {
      type: String,
      enum: {
        values: [...Object.values(track_enum), null],
        message: "Invalid second track.",
      },
      default: null,
    },

    status: {
      type: String,
      enum: {
        values: Object.values(enrollmentStatus_enum),
        message: "Invalid enrollment status.",
      },
      default: enrollmentStatus_enum.active,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    strict: true,
  },
);

enrollmentSchema.index({ enrollmentType: 1, status: 1 });
enrollmentSchema.index({ firstTrack: 1 });
enrollmentSchema.index({ secondTrack: 1 });

const EnrollmentModel =
  mongoose.models.Enrollment || mongoose.model("Enrollment", enrollmentSchema);

export default EnrollmentModel;
