import { Router } from "express";
import { authentication } from "../../middlewares/auth.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";
import { accessRole_enum } from "../../utils/enums/userEnums.js";
import {
  createStudent,
  getStudents,
  getStudentById,
  searchStudents,
  updateStudent,
  deleteStudent,
} from "./studentsServices.js";

const router = Router();

router.use(authentication);

// head only
router.post("/", requireRole(accessRole_enum.head), async (req, res, next) => {
  try {
    const data = await createStudent(req.body, req.user);
    return res.status(201).json({
      success: true,
      message: "Student created successfully",
      data,
    });
  } catch (err) {
    next(err);
  }
});

// head + core
router.get(
  "/",
  requireRole(accessRole_enum.head, accessRole_enum.core),
  async (req, res, next) => {
    try {
      const result = await getStudents(req.query);
      return res.status(200).json({
        success: true,
        message: "Students retrieved successfully",
        data: result.items,
        meta: result.meta,
      });
    } catch (err) {
      next(err);
    }
  },
);

router.get(
  "/search",
  requireRole(accessRole_enum.head, accessRole_enum.core),
  async (req, res, next) => {
    try {
      const data = await searchStudents(req.query);
      return res.status(200).json({
        success: true,
        message: "Search results",
        data,
      });
    } catch (err) {
      next(err);
    }
  },
);

router.get(
  "/:id",
  requireRole(accessRole_enum.head, accessRole_enum.core),
  async (req, res, next) => {
    try {
      const data = await getStudentById(req.params.id);
      return res.status(200).json({
        success: true,
        message: "Student retrieved successfully",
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
      const data = await updateStudent(req.params.id, req.body, req.user);
      return res.status(200).json({
        success: true,
        message: "Student updated successfully",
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
      await deleteStudent(req.params.id, req.user);
      return res.status(200).json({
        success: true,
        message: "Student deleted successfully",
        data: {},
      });
    } catch (err) {
      next(err);
    }
  },
);

export default router;
