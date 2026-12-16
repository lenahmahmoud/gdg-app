import UserModel from "../../DB/models/UserModel.js";
import StudentModel from "../../DB/models/StudentModel.js";
import EnrollmentModel from "../../DB/models/EnrollmentModel.js";
import TicketModel from "../../DB/models/TicketModel.js";
import HrPaidMemberModel from "../../DB/models/HrPaidMemberModel.js";
import {  enrollmentType_enum, ticketStatus_enum} from "../enums/trackEnums.js";
import { generateQrToken, generateTicketCode } from "../security/qrToken.js";

export const provisionFromHrMember = async (hrMember, options = {}) => {
  const { performedBy = null } = options;
  const email = hrMember.email.toLowerCase().trim();
  const user = await UserModel.findOne({
    email,
    isDeleted: false,
    emailVerifiedAt: { $ne: null },
  });

  
  let student = await StudentModel.findOne({ email, isDeleted: false });
  if (!student) {
    student = await StudentModel.create({
      userId: user?._id || null,
      hrPaidMemberId: hrMember._id,
      name: hrMember.name,
      email,
      track: hrMember.track,
    });
  } else {
    const updates = {};
    if (!student.userId && user) updates.userId = user._id;
    if (!student.hrPaidMemberId) updates.hrPaidMemberId = hrMember._id;
    if (Object.keys(updates).length > 0) {
      Object.assign(student, updates);
      await student.save();
    }
  }

  const enrollmentType =
    hrMember.defaultEnrollmentType || enrollmentType_enum.both_weeks;

  let enrollment = await EnrollmentModel.findOne({
    studentId: student._id,
    status: "active",
  });

  if (!enrollment) {
    const firstTrack =
      enrollmentType === enrollmentType_enum.second_week
        ? null
        : hrMember.track;
    const secondTrack =
      enrollmentType === enrollmentType_enum.first_week
        ? null
        : hrMember.track;

    enrollment = await EnrollmentModel.create({
      studentId: student._id,
      userId: user?._id || student.userId || null,
      email,
      enrollmentType,
      firstTrack,
      secondTrack,
      status: "active",
      createdBy: performedBy,
    });
  }

  // Ensure active ticket
  let ticket = await TicketModel.findOne({
    studentId: student._id,
    status: ticketStatus_enum.active,
  });

  let provisioned = false;
  if (!ticket) {
    ticket = await TicketModel.create({
      ticketCode: generateTicketCode(),
      qrToken: generateQrToken(),
      studentId: student._id,
      enrollmentId: enrollment._id,
      userId: user?._id || student.userId || null,
      email,
      track: hrMember.track,
      enrollmentType: enrollment.enrollmentType,
      status: ticketStatus_enum.active,
      generatedBy: performedBy,
    });
    provisioned = true;
  }

  // Mark HR member as claimed if user exists and not yet claimed
  if (user && !hrMember.claimedByUserId) {
    hrMember.claimedByUserId = user._id;
    hrMember.claimedAt = new Date();
    await hrMember.save();
  }

  return { student, enrollment, ticket, provisioned };
};

export const claimEligibilityForUser = async (user) => {
  if (!user?.email || !user.emailVerifiedAt) {
    return null;
  }

  const email = user.email.toLowerCase().trim();
  const hrMember = await HrPaidMemberModel.findOne({ email });

  if (!hrMember) {
    return null;
  }

  return provisionFromHrMember(hrMember);
};
