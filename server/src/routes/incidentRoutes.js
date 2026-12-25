import { Router } from "express";
import * as controller from "../controllers/incidentController.js";
import { validate } from "../middleware/validate.js";
import {
  assignBody,
  changeStatusBody,
  commentBody,
  createIncidentBody,
  idParams,
  listIncidentsQuery,
  reopenBody,
} from "../validators/schemas.js";

export const incidentRoutes = Router();
incidentRoutes.get("/", validate({ query: listIncidentsQuery }), controller.list);
incidentRoutes.post("/", validate({ body: createIncidentBody }), controller.create);
incidentRoutes.get("/:id", validate({ params: idParams }), controller.get);
incidentRoutes.patch("/:id/status", validate({ params: idParams, body: changeStatusBody }), controller.changeStatus);
incidentRoutes.patch("/:id/assignee", validate({ params: idParams, body: assignBody }), controller.assign);
incidentRoutes.post("/:id/reopen", validate({ params: idParams, body: reopenBody }), controller.reopen);
incidentRoutes.post("/:id/comments", validate({ params: idParams, body: commentBody }), controller.comment);
