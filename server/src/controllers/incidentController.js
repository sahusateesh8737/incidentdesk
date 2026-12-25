import * as incidentService from "../services/incidentService.js";

export async function list(req, res) {
  res.json(await incidentService.listIncidents(req.valid.query));
}

export async function get(req, res) {
  res.json(await incidentService.getIncident(req.valid.params.id));
}

export async function create(req, res) {
  res.status(201).json(await incidentService.createIncident(req.valid.body, req.user));
}

export async function changeStatus(req, res) {
  res.json(await incidentService.changeStatus(req.valid.params.id, req.valid.body, req.user));
}

export async function reopen(req, res) {
  res.json(await incidentService.reopenIncident(req.valid.params.id, req.valid.body.reason, req.user));
}

export async function assign(req, res) {
  res.json(await incidentService.assignIncident(req.valid.params.id, req.valid.body.assignee, req.user));
}

export async function comment(req, res) {
  res.status(201).json(await incidentService.addComment(req.valid.params.id, req.valid.body.message, req.user));
}
