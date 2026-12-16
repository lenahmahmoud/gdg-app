import DBConnection from "./DB/DBConnection.js";
import authRouter from "./modules/authModule/authController.js";
import hrMembersRouter from "./modules/hrMembersModule/hrMembersController.js";
import studentsRouter from "./modules/studentsModule/studentsController.js";
import enrollmentsRouter from "./modules/enrollmentsModule/enrollmentsController.js";

export default async function bootstrap(app, express) {
  app.use(express.json());
  await DBConnection();

  app.use("/api/v1/auth", authRouter);
  app.use("/api/v1/hr-members", hrMembersRouter);
  app.use("/api/v1/students", studentsRouter);
  app.use("/api/v1/enrollments", enrollmentsRouter);

  app.use("{/*any}", (req, res) => {
    return res.status(404).json({
      success: false,
      message: "Route not found",
      code: "NOT_FOUND",
    });
  });

  app.use((error, req, res, next) => {
    let status = error.cause?.status || 500;
    let code = error.cause?.code || "INTERNAL_ERROR";
    let message = error.message || "Internal server error";
    let errors = error.cause?.errors;

    if (error.code === 11000) {
      status = 409;
      code = "DUPLICATE_KEY";
      message = "Duplicate value";
      errors = undefined;
    }

    if (error.name === "CastError") {
      status = 400;
      code = "INVALID_ID";
      message = "Invalid id";
      errors = undefined;
    }

    if (error.name === "TokenExpiredError") {
      status = 401;
      code = "TOKEN_EXPIRED";
      message = "Token expired";
      errors = undefined;
    }

    if (error.name === "JsonWebTokenError") {
      status = 401;
      code = "INVALID_TOKEN";
      message = "Invalid token";
      errors = undefined;
    }

    if (error.name === "MulterError") {
      status = 400;
      code = "UPLOAD_ERROR";
      message = error.message || "File upload error";
      errors = undefined;
    }

    if (status === 500) {
      message = "Internal server error";
      code = "INTERNAL_ERROR";
      errors = undefined;
    }

    const response = { success: false, message, code };
    if (errors) {
      response.errors = errors;
    }

    return res.status(status).json(response);
  });
}
