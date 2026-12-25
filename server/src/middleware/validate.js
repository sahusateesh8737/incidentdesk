import { AppError } from "../utils/AppError.js";

/**
 * Validates parts of the request and puts the parsed values on req.valid.
 * Usage: validate({ params: idParams, body: commentBody })
 */
export const validate = (schemas) => (req, _res, next) => {
  const fields = {};
  req.valid = {};

  for (const [part, schema] of Object.entries(schemas)) {
    const result = schema.safeParse(req[part] ?? {});
    if (result.success) {
      req.valid[part] = result.data;
      continue;
    }
    for (const issue of result.error.issues) {
      const key = issue.path.join(".") || "form";
      fields[key] ??= issue.message;
    }
  }

  if (Object.keys(fields).length) throw new AppError(400, "Validation failed", fields);
  next();
};
