import { Router } from "express";
import multer from "multer";
import * as XLSX from "xlsx";
import { authentication } from "../../middlewares/auth.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";
import { accessRole_enum } from "../../utils/enums/userEnums.js";
import {
  addPaidMember,
  getPaidMembers,
  updatePaidMember,
  deletePaidMember,
  importHrSheet,
  syncHrMembers,
} from "./hrMembersServices.js";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

router.use(authentication);
router.use(requireRole(accessRole_enum.head));

router.post("/", async (req, res, next) => {
  try {
    const data = await addPaidMember(req.body, req.user);
    return res.status(201).json({
      success: true,
      message: "Paid member added successfully",
      data,
    });
  } catch (err) {
    next(err);
  }
});

router.get("/", async (req, res, next) => {
  try {
    const result = await getPaidMembers(req.query);
    return res.status(200).json({
      success: true,
      message: "Paid members retrieved successfully",
      data: result.items,
      meta: result.meta,
    });
  } catch (err) {
    next(err);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const data = await updatePaidMember(req.params.id, req.body, req.user);
    return res.status(200).json({
      success: true,
      message: "Paid member updated successfully",
      data,
    });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    await deletePaidMember(req.params.id, req.user);
    return res.status(200).json({
      success: true,
      message: "Paid member deleted successfully",
      data: {},
    });
  } catch (err) {
    next(err);
  }
});

router.post("/import", upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) {
      throw new Error("Validation failed", {
        cause: {
          status: 400,
          code: "VALIDATION_ERROR",
          errors: ["file is required (xlsx or csv)"],
        },
      });
    }

    const filename = (req.file.originalname || "").toLowerCase();
    if (
      !filename.endsWith(".xlsx") &&
      !filename.endsWith(".xls") &&
      !filename.endsWith(".csv")
    ) {
      throw new Error("Validation failed", {
        cause: {
          status: 400,
          code: "VALIDATION_ERROR",
          errors: ["Only .xlsx, .xls or .csv files are allowed"],
        },
      });
    }

    const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      throw new Error("Validation failed", {
        cause: {
          status: 400,
          code: "VALIDATION_ERROR",
          errors: ["Sheet is empty"],
        },
      });
    }

    const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
      defval: "",
    });

    const autoProvision = req.body?.autoProvision !== "false";
    const data = await importHrSheet(rows, req.user, { autoProvision });

    return res.status(200).json({
      success: true,
      message: "HR paid members sheet imported successfully.",
      data,
    });
  } catch (err) {
    next(err);
  }
});

router.post("/sync", async (req, res, next) => {
  try {
    const data = await syncHrMembers(req.user);
    return res.status(200).json({
      success: true,
      message: "HR members synced successfully",
      data,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
