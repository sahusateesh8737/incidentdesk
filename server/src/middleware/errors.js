import { AppError } from "../utils/AppError.js";

export function notFound(req, _res, next) {
  next(new AppError(404, `Route not found: ${req.method} ${req.path}`));
}

function toAppError(err) {
  if (err instanceof AppError) return err;
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern ?? {})[0] ?? "value";
    const message = `That ${field} is already in use`;
    return new AppError(409, message, { [field]: message });
  }
  if (err.type === "entity.parse.failed") return new AppError(400, "Request body is not valid JSON");
  if (err.type === "entity.too.large") return new AppError(413, "Request body is too large");
  return null;
}

// Express recognises error handlers by their four arguments.
export function errorHandler(err, _req, res, _next) {
  const known = toAppError(err);
  if (!known) console.error(err);

  const { status, message, fields } = known ?? { status: 500, message: "Something went wrong" };
  res.status(status).json({ error: { message, ...(fields && { fields }) } });
}
