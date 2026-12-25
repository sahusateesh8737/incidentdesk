import { Router } from "express";
import * as controller from "../controllers/serviceController.js";
import { requireAdmin } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { createServiceBody, idParams, updateServiceBody } from "../validators/schemas.js";

export const serviceRoutes = Router();
serviceRoutes.get("/", controller.list);
serviceRoutes.post("/", requireAdmin, validate({ body: createServiceBody }), controller.create);
serviceRoutes.patch("/:id", requireAdmin, validate({ params: idParams, body: updateServiceBody }), controller.update);
