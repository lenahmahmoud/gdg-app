import jwt from "jsonwebtoken";
import { TOKEN_SECRET_KEY } from "../../../config/configServices.js";
import { hasEmptyFields } from "../validation/validateRequiredFields.js";
import { isValidObjectId } from "../validation/isValidObjectId.js";
export const generateToken = async (_id, role) => {
  if (hasEmptyFields(_id, role)) {
    throw new Error("Bad request", {
      cause: {
        code: "VALIDATION_ERROR",
        status: 400,
        errors: ["Fill all the fields "],
      },
    });
  }
  if (!isValidObjectId(_id)) {
    throw new Error("Invalid id", {
      cause: { status: 400, code: "INVALID_ID" },
    });
  }

  const accessToken = jwt.sign({ _id, role }, TOKEN_SECRET_KEY, {
    expiresIn: "1h",
  });
  return accessToken;
};

export const verifyToken = async (token) => {
  if (!token) {
    throw new Error("Unauthorized", {
      cause: {
        status: 401,
        code: "TOKEN_REQUIRED",
      },
    });
  }

  const payload = jwt.verify(token, TOKEN_SECRET_KEY);

  if (!payload) {
    throw new Error("Unauthorized", {
      cause: { status: 401, code: "UNAUTHORIZED" },
    });
  }

  return payload;
};
