import mongoose from "mongoose";
import {
  track_enum,
  enrollmentType_enum,
  ticketStatus_enum,
} from "../../utils/enums/trackEnums.js";

const ticketSchema = new mongoose.Schema(
  {
    ticketCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    qrToken: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      index: true,
    },

    enrollmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Enrollment",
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

    track: {
      type: String,
      required: true,
      enum: {
        values: Object.values(track_enum),
        message: "Invalid track value.",
      },
    },

    enrollmentType: {
      type: String,
      enum: {
        values: Object.values(enrollmentType_enum),
        message: "Invalid enrollment type.",
      },
    },

    status: {
      type: String,
      enum: {
        values: Object.values(ticketStatus_enum),
        message: "Invalid ticket status.",
      },
      default: ticketStatus_enum.active,
    },

    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    regeneratedCount: {
      type: Number,
      default: 0,
    },

    issuedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    strict: true,
  },
);

ticketSchema.index({ status: 1, studentId: 1 });

const TicketModel =
  mongoose.models.Ticket || mongoose.model("Ticket", ticketSchema);

export default TicketModel;
