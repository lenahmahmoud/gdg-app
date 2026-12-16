import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      index: true,
    },

    targetType: {
      type: String,
      enum: [
        "user",
        "student",
        "enrollment",
        "ticket",
        "attendance",
        "event",
        "hr_member",
        "system",
      ],
      default: null,
    },

    targetId: {
      type: String,
      default: "",
    },

    targetEmail: {
      type: String,
      default: "",
    },

    targetName: {
      type: String,
      default: "",
    },

    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    performedByEmail: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    strict: true,
  },
);

const AuditLogModel =
  mongoose.models.AuditLog || mongoose.model("AuditLog", auditLogSchema);

export default AuditLogModel;
