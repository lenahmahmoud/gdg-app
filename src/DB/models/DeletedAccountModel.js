import mongoose from "mongoose";

const deletedAccountSchema = new mongoose.Schema(
  {
    originalUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    role: {
      type: String,
      required: true,
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    deletionSource: {
      type: String,
      required: true,
    },
    reason: {
      type: String,
      default: null,
    },
    deletedAt: {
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

const DeletedAccountModel =
  mongoose.models.DeletedAccount || mongoose.model("DeletedAccount", deletedAccountSchema);

export default DeletedAccountModel;