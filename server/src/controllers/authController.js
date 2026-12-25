import * as authService from "../services/authService.js";
import { User } from "../models/User.js";

export async function register(req, res) {
  res.status(201).json(await authService.register(req.valid.body));
}

export async function login(req, res) {
  res.json(await authService.login(req.valid.body));
}

export function me(req, res) {
  res.json({ user: authService.toPublicUser(req.user) });
}

export async function listUsers(_req, res) {
  res.json(await User.find().select("name email role").sort("name"));
}
