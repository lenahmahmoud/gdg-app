import { Router } from "express";
import { authentication } from "../../middlewares/auth.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";
import { accessRole_enum } from "../../utils/enums/userEnums.js";
import {
  enrollFirstWeek,
  enrollSecondWeek,
  enrollBothWeeks,
  getEnrollments,
  getStudentEnrollments,
  getMyEnrollments,
  updateEnrollment,
  deleteEnrollment,
} from "./enrollmentsServices.js";

const router = Router();

router.use(authentication);


router.get("/me", async (req, res, next) => {
  try {
    const data = await getMyEnrollments(req.user._id);
    return res.status(200).json({
      success: true,
      message: "My enrollments retrieved successfully",
      data,
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  "/first-week",
  requireRole(accessRole_enum.head),
  async (req, res, next) => {
    try {
      const data = await enrollFirstWeek(req.body, req.user);
      return res.status(201).json({
        success: true,
        message: "First week enrollment created successfully",
        data,
      });
    } catch (err) {
      next(err);
    }
  },
);

router.post(
  "/second-week",
  requireRole(accessRole_enum.head),
  async (req, res, next) => {
    try {
      const data = await enrollSecondWeek(req.body, req.user);
      return res.status(201).json({
        success: true,
        message: "Second week enrollment created successfully",
        data,
      });
    } catch (err) {
      next(err);
    }
  },
);

router.post(
  "/both-weeks",
  requireRole(accessRole_enum.head),
  async (req, res, next) => {
    try {
      const data = await enrollBothWeeks(req.body, req.user);
      return res.status(201).json({
        success: true,
        message: "Both weeks enrollment created successfully",
        data,
      });
    } catch (err) {
      next(err);
    }
  },
);

// head – list all
router.get(
  "/",
  requireRole(accessRole_enum.head),
  async (req, res, next) => {
    try {
      const result = await getEnrollments(req.query);
      return res.status(200).json({
        success: true,
        message: "Enrollments retrieved successfully",
        data: result.items,
        meta: result.meta,
      });
    } catch (err) {
      next(err);
    }
  },
);

// head + core – by student
router.get(
  "/student/:studentId",
  requireRole(accessRole_enum.head, accessRole_enum.core),
  async (req, res, next) => {
    try {
      const data = await getStudentEnrollments(req.params.studentId);
      return res.status(200).json({
        success: true,
        message: "Student enrollments retrieved successfully",
        data,
      });
    } catch (err) {
      next(err);
    }
  },
);

router.patch(
  "/:id",
  requireRole(accessRole_enum.head),
  async (req, res, next) => {
    try {
      const data = await updateEnrollment(req.params.id, req.body, req.user);
      return res.status(200).json({
        success: true,
        message: "Enrollment updated successfully",
        data,
      });
    } catch (err) {
      next(err);
    }
  },
);

router.delete(
  "/:id",
  requireRole(accessRole_enum.head),
  async (req, res, next) => {
    try {
      await deleteEnrollment(req.params.id, req.user);
      return res.status(200).json({
        success: true,
        message: "Enrollment cancelled successfully",
        data: {},
      });
    } catch (err) {
      next(err);
    }
  },
);

export default router;
