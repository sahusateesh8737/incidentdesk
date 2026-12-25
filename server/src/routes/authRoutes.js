import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";
import * as controller from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { AppError } from "../utils/AppError.js";
import { loginBody, registerBody } from "../validators/schemas.js";

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.isTest,
  handler: (_req, _res, next) => next(new AppError(429, "Too many attempts. Try again in a few minutes")),
});

export const authRoutes = Router();
authRoutes.post("/register", limiter, validate({ body: registerBody }), controller.register);
authRoutes.post("/login", limiter, validate({ body: loginBody }), controller.login);
authRoutes.get("/me", requireAuth, controller.me);
