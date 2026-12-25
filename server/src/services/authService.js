import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";

export const hashPassword = (password) => bcrypt.hash(password, 10);

export const toPublicUser = ({ _id, name, email, role }) => ({ _id, name, email, role });

function createSession(user) {
  const token = jwt.sign({ sub: user._id.toString() }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
  return { token, user: toPublicUser(user) };
}

export async function register({ name, email, password }) {
  const passwordHash = await hashPassword(password);
  const user = await User.create({ name, email, passwordHash });
  return createSession(user);
}

export async function login({ email, password }) {
  const user = await User.findOne({ email }).select("+passwordHash");
  const matches = user && (await bcrypt.compare(password, user.passwordHash));
  // Same message for both cases, so it does not reveal which emails exist.
  if (!matches) throw new AppError(401, "Email or password is incorrect");
  return createSession(user);
}
