import HrPaidMemberModel from "../../DB/models/HrPaidMemberModel.js";
import { hasEmptyFields } from "../../utils/validation/validateRequiredFields.js";
import { isValidObjectId } from "../../utils/validation/isValidObjectId.js";
import { TRACKS, track_enum } from "../../utils/enums/trackEnums.js";
import { writeAuditLog } from "../../utils/audit/auditHelper.js";
import { provisionFromHrMember } from "../../utils/provisioning/autoProvision.js";

const EMAIL_REGEX = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;

const normalizeEmail = (email) => String(email || "").toLowerCase().trim();

const isValidTrack = (track) => TRACKS.includes(track);

const parseSheetRows = (rows) => {
  // rows: array of objects with keys (case-insensitive): email, name, track
  const normalized = [];
  for (const row of rows) {
    const map = {};
    for (const [k, v] of Object.entries(row || {})) {
      map[String(k).toLowerCase().trim()] = v;
    }
    normalized.push({
      email: normalizeEmail(map.email),
      name: String(map.name || "").trim(),
      track: String(map.track || "").trim(),
      defaultEnrollmentType: map.defaultenrollmenttype
        ? String(map.defaultenrollmenttype).trim()
        : undefined,
    });
  }
  return normalized;
};

export const addPaidMember = async ({ email, name, track, defaultEnrollmentType }, actor) => {
  if (hasEmptyFields(email, name, track)) {
    throw new Error("Validation failed", {
      cause: {
        status: 400,
        code: "VALIDATION_ERROR",
        errors: ["email, name and track are required"],
      },
    });
  }

  const normalizedEmail = normalizeEmail(email);
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw new Error("Validation failed", {
      cause: {
        status: 400,
        code: "VALIDATION_ERROR",
        errors: ["Invalid email format"],
      },
    });
  }

  if (!isValidTrack(track)) {
    throw new Error("Validation failed", {
      cause: {
        status: 400,
        code: "VALIDATION_ERROR",
        errors: [`Invalid track. Allowed: ${TRACKS.join(", ")}`],
      },
    });
  }

  const existing = await HrPaidMemberModel.findOne({ email: normalizedEmail });
  if (existing) {
    throw new Error("Paid member with this email already exists", {
      cause: { status: 409, code: "DUPLICATE_EMAIL" },
    });
  }

  const member = await HrPaidMemberModel.create({
    email: normalizedEmail,
    name: name.trim(),
    track,
    defaultEnrollmentType: defaultEnrollmentType || undefined,
    importedBy: actor?._id || null,
  });

  await writeAuditLog({
    action: "add_hr_member",
    targetType: "hr_member",
    targetId: member._id,
    targetEmail: member.email,
    targetName: member.name,
    details: { track: member.track },
    performedBy: actor._id,
    performedByEmail: actor.email,
  });

  return {
    id: member._id,
    email: member.email,
    name: member.name,
    track: member.track,
    defaultEnrollmentType: member.defaultEnrollmentType,
    claimedByUserId: member.claimedByUserId,
    claimedAt: member.claimedAt,
    createdAt: member.createdAt,
  };
};

export const getPaidMembers = async (query = {}) => {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 20));
  const skip = (page - 1) * limit;

  const filter = {};
  if (query.track && isValidTrack(query.track)) {
    filter.track = query.track;
  }
  if (query.claimed === "true") {
    filter.claimedByUserId = { $ne: null };
  } else if (query.claimed === "false") {
    filter.claimedByUserId = null;
  }
  if (query.search) {
    const q = String(query.search).trim();
    filter.$or = [
      { name: { $regex: q, $options: "i" } },
      { email: { $regex: q, $options: "i" } },
    ];
  }

  const [items, total] = await Promise.all([
    HrPaidMemberModel.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    HrPaidMemberModel.countDocuments(filter),
  ]);

  return {
    items: items.map((m) => ({
      id: m._id,
      email: m.email,
      name: m.name,
      track: m.track,
      defaultEnrollmentType: m.defaultEnrollmentType,
      claimedByUserId: m.claimedByUserId,
      claimedAt: m.claimedAt,
      createdAt: m.createdAt,
    })),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

export const updatePaidMember = async (id, body, actor) => {
  if (!isValidObjectId(id)) {
    throw new Error("Invalid id", {
      cause: { status: 400, code: "INVALID_ID" },
    });
  }

  const member = await HrPaidMemberModel.findById(id);
  if (!member) {
    throw new Error("Paid member not found", {
      cause: { status: 404, code: "NOT_FOUND" },
    });
  }

  if (body.email !== undefined) {
    const normalizedEmail = normalizeEmail(body.email);
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      throw new Error("Validation failed", {
        cause: {
          status: 400,
          code: "VALIDATION_ERROR",
          errors: ["Invalid email format"],
        },
      });
    }
    const dup = await HrPaidMemberModel.findOne({
      email: normalizedEmail,
      _id: { $ne: id },
    });
    if (dup) {
      throw new Error("Email already used by another paid member", {
        cause: { status: 409, code: "DUPLICATE_EMAIL" },
      });
    }
    member.email = normalizedEmail;
  }

  if (body.name !== undefined) {
    if (hasEmptyFields(body.name)) {
      throw new Error("Validation failed", {
        cause: {
          status: 400,
          code: "VALIDATION_ERROR",
          errors: ["name cannot be empty"],
        },
      });
    }
    member.name = body.name.trim();
  }

  if (body.track !== undefined) {
    if (!isValidTrack(body.track)) {
      throw new Error("Validation failed", {
        cause: {
          status: 400,
          code: "VALIDATION_ERROR",
          errors: [`Invalid track. Allowed: ${TRACKS.join(", ")}`],
        },
      });
    }
    member.track = body.track;
  }

  if (body.defaultEnrollmentType !== undefined) {
    member.defaultEnrollmentType = body.defaultEnrollmentType;
  }

  await member.save();

  await writeAuditLog({
    action: "update_hr_member",
    targetType: "hr_member",
    targetId: member._id,
    targetEmail: member.email,
    targetName: member.name,
    details: { updates: body },
    performedBy: actor._id,
    performedByEmail: actor.email,
  });

  return {
    id: member._id,
    email: member.email,
    name: member.name,
    track: member.track,
    defaultEnrollmentType: member.defaultEnrollmentType,
    claimedByUserId: member.claimedByUserId,
    claimedAt: member.claimedAt,
  };
};

export const deletePaidMember = async (id, actor) => {
  if (!isValidObjectId(id)) {
    throw new Error("Invalid id", {
      cause: { status: 400, code: "INVALID_ID" },
    });
  }

  const member = await HrPaidMemberModel.findById(id);
  if (!member) {
    throw new Error("Paid member not found", {
      cause: { status: 404, code: "NOT_FOUND" },
    });
  }

  await HrPaidMemberModel.deleteOne({ _id: id });

  await writeAuditLog({
    action: "delete_hr_member",
    targetType: "hr_member",
    targetId: id,
    targetEmail: member.email,
    targetName: member.name,
    details: {},
    performedBy: actor._id,
    performedByEmail: actor.email,
  });

  return {};
};

export const importHrSheet = async (rawRows, actor, { autoProvision = true } = {}) => {
  const rows = parseSheetRows(rawRows);

  let inserted = 0;
  let updated = 0;
  let skippedInvalid = 0;
  let autoProvisionedTickets = 0;
  const errors = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNum = i + 2; // assume header is row 1

    if (!row.email || !EMAIL_REGEX.test(row.email)) {
      skippedInvalid++;
      errors.push({
        row: rowNum,
        email: row.email || "",
        reason: "Invalid email format",
      });
      continue;
    }

    if (!row.name) {
      skippedInvalid++;
      errors.push({
        row: rowNum,
        email: row.email,
        reason: "Name is required",
      });
      continue;
    }

    if (!isValidTrack(row.track)) {
      skippedInvalid++;
      errors.push({
        row: rowNum,
        email: row.email,
        reason: `Invalid track '${row.track}'`,
      });
      continue;
    }

    try {
      let member = await HrPaidMemberModel.findOne({ email: row.email });
      if (member) {
        member.name = row.name;
        member.track = row.track;
        if (row.defaultEnrollmentType) {
          member.defaultEnrollmentType = row.defaultEnrollmentType;
        }
        await member.save();
        updated++;
      } else {
        member = await HrPaidMemberModel.create({
          email: row.email,
          name: row.name,
          track: row.track,
          defaultEnrollmentType: row.defaultEnrollmentType || undefined,
          importedBy: actor._id,
        });
        inserted++;
      }

      if (autoProvision) {
        const result = await provisionFromHrMember(member, {
          performedBy: actor._id,
        });
        if (result.provisioned) {
          autoProvisionedTickets++;
        }
      }
    } catch (err) {
      skippedInvalid++;
      errors.push({
        row: rowNum,
        email: row.email,
        reason: err.message || "Unknown error",
      });
    }
  }

  await writeAuditLog({
    action: "import_hr_sheet",
    targetType: "hr_member",
    targetId: "",
    targetEmail: "",
    targetName: "",
    details: {
      totalRows: rows.length,
      inserted,
      updated,
      skippedInvalid,
      autoProvisionedTickets,
    },
    performedBy: actor._id,
    performedByEmail: actor.email,
  });

  return {
    totalRows: rows.length,
    inserted,
    updated,
    skippedInvalid,
    autoProvisionedTickets,
    errors,
  };
};

export const syncHrMembers = async (actor) => {
  const unclaimed = await HrPaidMemberModel.find({
    claimedByUserId: null,
  });

  let provisioned = 0;
  let skipped = 0;

  for (const member of unclaimed) {
    const result = await provisionFromHrMember(member, {
      performedBy: actor._id,
    });
    if (result.provisioned) {
      provisioned++;
    } else {
      skipped++;
    }
  }

  await writeAuditLog({
    action: "sync_hr_members",
    targetType: "hr_member",
    targetId: "",
    details: { scanned: unclaimed.length, provisioned, skipped },
    performedBy: actor._id,
    performedByEmail: actor.email,
  });

  return {
    scanned: unclaimed.length,
    provisioned,
    skipped,
  };
};
