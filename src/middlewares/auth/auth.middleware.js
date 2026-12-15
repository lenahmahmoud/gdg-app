import UserModel from "../../DB/models/UserModel.js";
import { verifyToken } from "../../utils/security/token.js";
export const authentication = async (req, res, next) => {
  const token = req.headers.authorization;

  if (!token) {
    throw new Error("Unauthorized", {
      cause: {
        status: 401,
        code: "TOKEN_REQUIRED",
      },
    });
  }

  const { _id } = verifyToken(token);
  const user = await UserModel.findOne({ _id });

  if (!user || user.isDeleted || user.isDisabled) {
    throw new Error("Unauthorized", {
      cause: { status: 401, code: "UNAUTHORIZED" },
    });
  }
  req.user = user;

  next();
};
