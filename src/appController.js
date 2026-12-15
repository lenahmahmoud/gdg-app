import DBConnection from "./DB/DBConnection.js";
import authRouter from "./modules/authModule/authController.js";

export default async function bootstrap(app, express) {
  app.use(express.json());
  await DBConnection();

  app.use("/auth", authRouter);

  app.use("{/*any}", (req, res) => {
    return res.json({ message: "invalid routing" });
  });
  app.use((error, req, res, next) => {
    const message = error.message || "internal server error";
    const status = error.cause?.status || 500;
    const code = error.cause?.code || "internal error";
    const errors = error.cause?.errors || undefined;
    return res.status(status).json({ success: false, message, code  , errors});
  });
}
