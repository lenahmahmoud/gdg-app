import StudentModel from "../../DB/models/StudentModel.js";
import UserModel from "../../DB/models/UserModel.js";
import EnrollmentModel from "../../DB/models/EnrollmentModel.js";
import TicketModel from "../../DB/models/TicketModel.js";
import { hasEmptyFields } from "../../utils/validation/validateRequiredFields.js";
import { isValidObjectId } from "../../utils/validation/isValidObjectId.js";
import { TRACKS } from "../../utils/enums/trackEnums.js";
import { ticketStatus_enum } from "../../utils/enums/trackEnums.js";
import { writeAuditLog } from "../../utils/audit/auditHelper.js";

const EMAIL_REGEX = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;
const normalizeEmail = (email) => String(email || "").toLowerCase().trim();
const isValidTrack = (track) => TRACKS.includes(track);

export const createStudent = async (body, actor) => {
  const { name, email, phone, track } = body;

  if (hasEmptyFields(name, email, track)) {
    throw new Error("Validation failed", {
      cause: {
        status: 400,
        code: "VALIDATION_ERROR",
        errors: ["name, email and track are required"],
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

  const existing = await StudentModel.findOne({
    email: normalizedEmail,
    isDeleted: false,
  });
  if (existing) {
    throw new Error("Student with this email already exists", {
      cause: { status: 409, code: "DUPLICATE_EMAIL" },
    });
  }

  // Link to existing user if email matches
  const user = await UserModel.findOne({
    email: normalizedEmail,
    isDeleted: false,
  });

  const student = await StudentModel.create({
    name: name.trim(),
    email: normalizedEmail,
    phone: phone ? String(phone).trim() : "",
    track,
    userId: user?._id || null,
  });

  await writeAuditLog({
    action: "create_student",
    targetType: "student",
    targetId: student._id,
    targetEmail: student.email,
    targetName: student.name,
    details: { track: student.track },
    performedBy: actor._id,
    performedByEmail: actor.email,
  });

  return formatStudent(student);
};

export const getStudents = async (query = {}) => {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 20));
  const skip = (page - 1) * limit;

  const filter = { isDeleted: false };
  if (query.track && isValidTrack(query.track)) {
    filter.track = query.track;
  }
  if (query.search) {
    const q = String(query.search).trim();
    filter.$or = [
      { name: { $regex: q, $options: "i" } },
      { email: { $regex: q, $options: "i" } },
    ];
  }

  const [items, total] = await Promise.all([
    StudentModel.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    StudentModel.countDocuments(filter),
  ]);

  return {
    items: items.map(formatStudent),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

export const getStudentById = async (id) => {
  if (!isValidObjectId(id)) {
    throw new Error("Invalid id", {
      cause: { status: 400, code: "INVALID_ID" },
    });
  }

  const student = await StudentModel.findOne({
    _id: id,
    isDeleted: false,
  }).lean();

  if (!student) {
    throw new Error("Student not found", {
      cause: { status: 404, code: "NOT_FOUND" },
    });
  }

  const [enrollments, tickets] = await Promise.all([
    EnrollmentModel.find({ studentId: id, status: "active" }).lean(),
    TicketModel.find({ studentId: id }).lean(),
  ]);

  return {
    ...formatStudent(student),
    enrollments: enrollments.map((e) => ({
      id: e._id,
      enrollmentType: e.enrollmentType,
      firstTrack: e.firstTrack,
      secondTrack: e.secondTrack,
      status: e.status,
    })),
    tickets: tickets.map((t) => ({
      id: t._id,
      ticketCode: t.ticketCode,
      status: t.status,
      track: t.track,
      enrollmentType: t.enrollmentType,
    })),
  };
};

export const searchStudents = async (query = {}) => {
  const q = String(query.q || "").trim();
  if (!q) {
    throw new Error("Validation failed", {
      cause: {
        status: 400,
        code: "VALIDATION_ERROR",
        errors: ["q query parameter is required"],
      },
    });
  }

  const limit = Math.min(50, Math.max(1, parseInt(query.limit) || 20));

  // Search by name / email
  const byFields = await StudentModel.find({
    isDeleted: false,
    $or: [
      { name: { $regex: q, $options: "i" } },
      { email: { $regex: q, $options: "i" } },
    ],
  })
    .limit(limit)
    .lean();

  // Also search by ticketCode
  const tickets = await TicketModel.find({
    ticketCode: { $regex: q, $options: "i" },
  })
    .limit(limit)
    .lean();

  const studentIdsFromTickets = tickets.map((t) => t.studentId);
  const byTicket =
    studentIdsFromTickets.length > 0
      ? await StudentModel.find({
          _id: { $in: studentIdsFromTickets },
          isDeleted: false,
        }).lean()
      : [];

  const map = new Map();
  for (const s of [...byFields, ...byTicket]) {
    map.set(String(s._id), s);
  }

  return Array.from(map.values())
    .slice(0, limit)
    .map(formatStudent);
};

export const updateStudent = async (id, body, actor) => {
  if (!isValidObjectId(id)) {
    throw new Error("Invalid id", {
      cause: { status: 400, code: "INVALID_ID" },
    });
  }

  const student = await StudentModel.findOne({ _id: id, isDeleted: false });
  if (!student) {
    throw new Error("Student not found", {
      cause: { status: 404, code: "NOT_FOUND" },
    });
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
    student.name = body.name.trim();
  }

  if (body.phone !== undefined) {
    student.phone = String(body.phone || "").trim();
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
    student.track = body.track;
  }

  await student.save();

  await writeAuditLog({
    action: "update_student",
    targetType: "student",
    targetId: student._id,
    targetEmail: student.email,
    targetName: student.name,
    details: { updates: body },
    performedBy: actor._id,
    performedByEmail: actor.email,
  });

  return formatStudent(student);
};

export const deleteStudent = async (id, actor) => {
  if (!isValidObjectId(id)) {
    throw new Error("Invalid id", {
      cause: { status: 400, code: "INVALID_ID" },
    });
  }

  const student = await StudentModel.findOne({ _id: id, isDeleted: false });
  if (!student) {
    throw new Error("Student not found", {
      cause: { status: 404, code: "NOT_FOUND" },
    });
  }

  student.isDeleted = true;
  student.deletedAt = new Date();
  await student.save();
  await TicketModel.updateMany(
    { studentId: id, status: ticketStatus_enum.active },
    { $set: { status: ticketStatus_enum.revoked } },
  );

  await writeAuditLog({
    action: "delete_student",
    targetType: "student",
    targetId: student._id,
    targetEmail: student.email,
    targetName: student.name,
    details: {},
    performedBy: actor._id,
    performedByEmail: actor.email,
  });

  return {};
};

function formatStudent(s) {
  return {
    id: s._id,
    userId: s.userId || null,
    hrPaidMemberId: s.hrPaidMemberId || null,
    name: s.name,
    email: s.email,
    phone: s.phone || "",
    track: s.track,
    isDeleted: s.isDeleted || false,
    createdAt: s.createdAt,
  };
}
