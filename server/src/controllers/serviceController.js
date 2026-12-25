import { Service } from "../models/Service.js";
import { AppError } from "../utils/AppError.js";

export async function list(_req, res) {
  res.json(await Service.find().sort("name"));
}

export async function create(req, res) {
  res.status(201).json(await Service.create(req.valid.body));
}

export async function update(req, res) {
  const service = await Service.findByIdAndUpdate(req.valid.params.id, req.valid.body, {
    returnDocument: "after",
    runValidators: true,
  });
  if (!service) throw new AppError(404, "Service not found");
  res.json(service);
}
