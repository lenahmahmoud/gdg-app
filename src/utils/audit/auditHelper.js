import AuditLogModel from "../../DB/models/AuditLogModel.js";

export const writeAuditLog = async ({
  action,
  targetType,
  targetId = "",
  targetEmail = "",
  targetName = "",
  details = {},
  performedBy,
  performedByEmail,
}) => {
  try {
    await AuditLogModel.create({
      action,
      targetType,
      targetId: String(targetId || ""),
      targetEmail,
      targetName,
      details,
      performedBy,
      performedByEmail,
    });
  } catch (err) {
    console.error("Failed to write audit log:", err.message);
  }
};
