export const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      throw new Error("Unauthorized", {
        cause: { status: 401, code: "UNAUTHORIZED" },
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      throw new Error("You don't have permission to perform this action", {
        cause: { status: 403, code: "FORBIDDEN" },
      });
    }

    next();
  };
};