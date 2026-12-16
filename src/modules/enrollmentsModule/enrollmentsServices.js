import EnrollmentModel from "../../DB/models/EnrollmentModel.js";
import StudentModel from "../../DB/models/StudentModel.js";
import TicketModel from "../../DB/models/TicketModel.js";
import { hasEmptyFields } from "../../utils/validation/validateRequiredFields.js";
import { isValidObjectId } from "../../utils/validation/isValidObjectId.js";
import {
  TRACKS,
  enrollmentType_enum,
  enrollmentStatus_enum,
  ticketStatus_enum,
} from "../../utils/enums/trackEnums.js";
import { writeAuditLog } from "../../utils/audit/auditHelper.js";
import { generateQrToken, generateTicketCode } from "../../utils/security/qrToken.js";

const isValidTrack = (track) => TRACKS.includes(track);

const resolveStudent = async ({ studentId, email, name, track }) => {
  if (studentId) {
    if (!isValidObjectId(studentId)) {
      throw new Error("Invalid studentId", {
        cause: { status: 400, code: "INVALID_ID" },
      });
    }
    const student = await StudentModel.findOne({
      _id: studentId,
      isDeleted: false,
    });
    if (!student) {
      throw new Error("Student not found", {
        cause: { status: 404, code: "NOT_FOUND" },
      });
    }
    return student;
  }

  // Create / find by email + name
  if (hasEmptyFields(email, name, track)) {
    throw new Error("Validation failed", {
      cause: {
        status: 400,
        code: "VALIDATION_ERROR",
        errors: ["studentId or (email, name, track) are required"],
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

  const normalizedEmail = String(email).toLowerCase().trim();
  let student = await StudentModel.findOne({
    email: normalizedEmail,
    isDeleted: false,
  });

  if (!student) {
    student = await StudentModel.create({
      name: name.trim(),
      email: normalizedEmail,
      track,
    });
  }

  return student;
};

const ensureTicketForEnrollment = async (student, enrollment, actor) => {
  const existing = await TicketModel.findOne({
    studentId: student._id,
    status: ticketStatus_enum.active,
  });
  if (existing) return existing;

  return TicketModel.create({
    ticketCode: generateTicketCode(),
    qrToken: generateQrToken(),
    studentId: student._id,
    enrollmentId: enrollment._id,
    userId: student.userId || null,
    email: student.email,
    track: student.track,
    enrollmentType: enrollment.enrollmentType,
    status: ticketStatus_enum.active,
    generatedBy: actor?._id || null,
  });
};

export const enrollFirstWeek = async (body, actor) => {
  const { firstTrack } = body;
  if (!firstTrack || !isValidTrack(firstTrack)) {
    throw new Error("Validation failed", {
      cause: {
        status: 400,
        code: "VALIDATION_ERROR",
        errors: [`firstTrack is required and must be one of: ${TRACKS.join(", ")}`],
      },
    });
  }

  const student = await resolveStudent({
    studentId: body.studentId,
    email: body.email,
    name: body.name,
    track: firstTrack,
  });

  // Check existing active enrollment of same type
  const existing = await EnrollmentModel.findOne({
    studentId: student._id,
    enrollmentType: enrollmentType_enum.first_week,
    status: enrollmentStatus_enum.active,
  });
  if (existing) {
    throw new Error("Student already has an active first_week enrollment", {
      cause: { status: 409, code: "ALREADY_ENROLLED" },
    });
  }

  const enrollment = await EnrollmentModel.create({
    studentId: student._id,
    userId: student.userId || null,
    email: student.email,
    enrollmentType: enrollmentType_enum.first_week,
    firstTrack,
    secondTrack: null,
    status: enrollmentStatus_enum.active,
    createdBy: actor._id,
  });

  const ticket = await ensureTicketForEnrollment(student, enrollment, actor);

  await writeAuditLog({
    action: "enroll_first_week",
    targetType: "enrollment",
    targetId: enrollment._id,
    targetEmail: student.email,
    targetName: student.name,
    details: { firstTrack },
    performedBy: actor._id,
    performedByEmail: actor.email,
  });

  return formatEnrollment(enrollment, ticket);
};

export const enrollSecondWeek = async (body, actor) => {
  const { secondTrack } = body;
  if (!secondTrack || !isValidTrack(secondTrack)) {
    throw new Error("Validation failed", {
      cause: {
        status: 400,
        code: "VALIDATION_ERROR",
        errors: [`secondTrack is required and must be one of: ${TRACKS.join(", ")}`],
      },
    });
  }

  const student = await resolveStudent({
    studentId: body.studentId,
    email: body.email,
    name: body.name,
    track: secondTrack,
  });

  const existing = await EnrollmentModel.findOne({
    studentId: student._id,
    enrollmentType: enrollmentType_enum.second_week,
    status: enrollmentStatus_enum.active,
  });
  if (existing) {
    throw new Error("Student already has an active second_week enrollment", {
      cause: { status: 409, code: "ALREADY_ENROLLED" },
    });
  }

  const enrollment = await EnrollmentModel.create({
    studentId: student._id,
    userId: student.userId || null,
    email: student.email,
    enrollmentType: enrollmentType_enum.second_week,
    firstTrack: null,
    secondTrack,
    status: enrollmentStatus_enum.active,
    createdBy: actor._id,
  });

  const ticket = await ensureTicketForEnrollment(student, enrollment, actor);

  await writeAuditLog({
    action: "enroll_second_week",
    targetType: "enrollment",
    targetId: enrollment._id,
    targetEmail: student.email,
    targetName: student.name,
    details: { secondTrack },
    performedBy: actor._id,
    performedByEmail: actor.email,
  });

  return formatEnrollment(enrollment, ticket);
};

export const enrollBothWeeks = async (body, actor) => {
  const { firstTrack, secondTrack } = body;
  if (!firstTrack || !isValidTrack(firstTrack)) {
    throw new Error("Validation failed", {
      cause: {
        status: 400,
        code: "VALIDATION_ERROR",
        errors: [`firstTrack is required and must be one of: ${TRACKS.join(", ")}`],
      },
    });
  }
  if (!secondTrack || !isValidTrack(secondTrack)) {
    throw new Error("Validation failed", {
      cause: {
        status: 400,
        code: "VALIDATION_ERROR",
        errors: [`secondTrack is required and must be one of: ${TRACKS.join(", ")}`],
      },
    });
  }

  const student = await resolveStudent({
    studentId: body.studentId,
    email: body.email,
    name: body.name,
    track: firstTrack,
  });

  const existing = await EnrollmentModel.findOne({
    studentId: student._id,
    enrollmentType: enrollmentType_enum.both_weeks,
    status: enrollmentStatus_enum.active,
  });
  if (existing) {
    throw new Error("Student already has an active both_weeks enrollment", {
      cause: { status: 409, code: "ALREADY_ENROLLED" },
    });
  }

  const enrollment = await EnrollmentModel.create({
    studentId: student._id,
    userId: student.userId || null,
    email: student.email,
    enrollmentType: enrollmentType_enum.both_weeks,
    firstTrack,
    secondTrack,
    status: enrollmentStatus_enum.active,
    createdBy: actor._id,
  });

  const ticket = await ensureTicketForEnrollment(student, enrollment, actor);

  await writeAuditLog({
    action: "enroll_both_weeks",
    targetType: "enrollment",
    targetId: enrollment._id,
    targetEmail: student.email,
    targetName: student.name,
    details: { firstTrack, secondTrack },
    performedBy: actor._id,
    performedByEmail: actor.email,
  });

  return formatEnrollment(enrollment, ticket);
};

export const getEnrollments = async (query = {}) => {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 20));
  const skip = (page - 1) * limit;

  const filter = {};
  if (query.enrollmentType) {
    filter.enrollmentType = query.enrollmentType;
  }
  if (query.status) {
    filter.status = query.status;
  }
  if (query.track) {
    filter.$or = [{ firstTrack: query.track }, { secondTrack: query.track }];
  }

  const [items, total] = await Promise.all([
    EnrollmentModel.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    EnrollmentModel.countDocuments(filter),
  ]);

  return {
    items: items.map((e) => formatEnrollment(e)),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

export const getStudentEnrollments = async (studentId) => {
  if (!isValidObjectId(studentId)) {
    throw new Error("Invalid id", {
      cause: { status: 400, code: "INVALID_ID" },
    });
  }

  const student = await StudentModel.findOne({
    _id: studentId,
    isDeleted: false,
  });
  if (!student) {
    throw new Error("Student not found", {
      cause: { status: 404, code: "NOT_FOUND" },
    });
  }

  const enrollments = await EnrollmentModel.find({ studentId }).lean();
  return enrollments.map((e) => formatEnrollment(e));
};

export const getMyEnrollments = async (userId) => {
  const enrollments = await EnrollmentModel.find({ userId }).lean();
  return enrollments.map((e) => formatEnrollment(e));
};

export const updateEnrollment = async (id, body, actor) => {
  if (!isValidObjectId(id)) {
    throw new Error("Invalid id", {
      cause: { status: 400, code: "INVALID_ID" },
    });
  }

  const enrollment = await EnrollmentModel.findById(id);
  if (!enrollment) {
    throw new Error("Enrollment not found", {
      cause: { status: 404, code: "NOT_FOUND" },
    });
  }

  if (body.enrollmentType !== undefined) {
    if (!Object.values(enrollmentType_enum).includes(body.enrollmentType)) {
      throw new Error("Validation failed", {
        cause: {
          status: 400,
          code: "VALIDATION_ERROR",
          errors: ["Invalid enrollmentType"],
        },
      });
    }
    enrollment.enrollmentType = body.enrollmentType;
  }

  if (body.firstTrack !== undefined) {
    if (body.firstTrack !== null && !isValidTrack(body.firstTrack)) {
      throw new Error("Validation failed", {
        cause: {
          status: 400,
          code: "VALIDATION_ERROR",
          errors: ["Invalid firstTrack"],
        },
      });
    }
    enrollment.firstTrack = body.firstTrack;
  }

  if (body.secondTrack !== undefined) {
    if (body.secondTrack !== null && !isValidTrack(body.secondTrack)) {
      throw new Error("Validation failed", {
        cause: {
          status: 400,
          code: "VALIDATION_ERROR",
          errors: ["Invalid secondTrack"],
        },
      });
    }
    enrollment.secondTrack = body.secondTrack;
  }

  if (body.status !== undefined) {
    if (!Object.values(enrollmentStatus_enum).includes(body.status)) {
      throw new Error("Validation failed", {
        cause: {
          status: 400,
          code: "VALIDATION_ERROR",
          errors: ["Invalid status"],
        },
      });
    }
    enrollment.status = body.status;
  }

  await enrollment.save();

  await writeAuditLog({
    action: "update_enrollment",
    targetType: "enrollment",
    targetId: enrollment._id,
    targetEmail: enrollment.email,
    details: { updates: body },
    performedBy: actor._id,
    performedByEmail: actor.email,
  });

  return formatEnrollment(enrollment);
};

export const deleteEnrollment = async (id, actor) => {
  if (!isValidObjectId(id)) {
    throw new Error("Invalid id", {
      cause: { status: 400, code: "INVALID_ID" },
    });
  }

  const enrollment = await EnrollmentModel.findById(id);
  if (!enrollment) {
    throw new Error("Enrollment not found", {
      cause: { status: 404, code: "NOT_FOUND" },
    });
  }

  enrollment.status = enrollmentStatus_enum.cancelled;
  await enrollment.save();

  // Revoke linked active tickets
  await TicketModel.updateMany(
    { enrollmentId: id, status: ticketStatus_enum.active },
    { $set: { status: ticketStatus_enum.revoked } },
  );

  await writeAuditLog({
    action: "delete_enrollment",
    targetType: "enrollment",
    targetId: enrollment._id,
    targetEmail: enrollment.email,
    details: {},
    performedBy: actor._id,
    performedByEmail: actor.email,
  });

  return {};
};

function formatEnrollment(e, ticket = null) {
  const result = {
    id: e._id,
    studentId: e.studentId,
    userId: e.userId || null,
    email: e.email,
    enrollmentType: e.enrollmentType,
    firstTrack: e.firstTrack,
    secondTrack: e.secondTrack,
    status: e.status,
    createdAt: e.createdAt,
  };
  if (ticket) {
    result.ticket = {
      id: ticket._id,
      ticketCode: ticket.ticketCode,
      qrToken: ticket.qrToken,
      status: ticket.status,
    };
  }
  return result;
}
