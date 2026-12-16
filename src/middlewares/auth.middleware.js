import UserModel from "../DB/models/UserModel.js";
import { verifyAccessToken } from "../utils/security/token.js";

export const authentication = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new Error("Unauthorized", {
        cause: {
          status: 401,
          code: "TOKEN_REQUIRED",
        },
      });
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
      throw new Error("Unauthorized", {
        cause: {
          status: 401,
          code: "TOKEN_REQUIRED",
        },
      });
    }

    const decoded = verifyAccessToken(token);
    const user = await UserModel.findById(decoded._id);

    if (!user || user.isDeleted || user.isDisabled) {
      throw new Error("Unauthorized", {
        cause: { status: 401, code: "UNAUTHORIZED" },
      });
    }

    if (user.passwordChangedAt && decoded.iat) {
      const changedAt = Math.floor(user.passwordChangedAt.getTime() / 1000);
      if (decoded.iat < changedAt) {
        throw new Error("Unauthorized", {
          cause: { status: 401, code: "UNAUTHORIZED" },
        });
      }
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};
