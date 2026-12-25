import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";

export async function requireAuth(req, _res, next) {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) throw new AppError(401, "Please log in");

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
  } catch {
    throw new AppError(401, "Your session has expired. Please log in again");
  }

  // Load the user each time so role changes apply immediately.
  const user = await User.findById(payload.sub);
  if (!user) throw new AppError(401, "Please log in");
  req.user = user;
  next();
}

export function requireAdmin(req, _res, next) {
  if (req.user.role !== "admin") throw new AppError(403, "Only admins can do this");
  next();
}
