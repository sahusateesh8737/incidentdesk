import { Incident } from "../models/Incident.js";
import { Service } from "../models/Service.js";
import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";

export const TRANSITIONS = {
  open: ["investigating"],
  investigating: ["resolved"],
  resolved: [],
};

const DETAIL_REFS = [
  { path: "service", select: "name isActive" },
  { path: "reporter", select: "name" },
  { path: "assignee", select: "name" },
  { path: "timeline.user", select: "name" },
];

const isAdmin = (user) => user.role === "admin";
const sameId = (a, b) => Boolean(a && b) && a.toString() === b.toString();
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

async function findIncident(id) {
  const incident = await Incident.findById(id);
  if (!incident) throw new AppError(404, "Incident not found");
  return incident;
}

async function findAssignee(id) {
  const user = await User.findById(id);
  if (!user) throw new AppError(400, "Validation failed", { assignee: "User not found" });
  return user;
}

/**
 * Applies an update only if the incident still matches what we checked.
 * If another request changed it in between, nothing is overwritten.
 */
async function updateIfUnchanged(filter, update) {
  const updated = await Incident.findOneAndUpdate(filter, update, {
    returnDocument: "after",
    runValidators: true,
  }).populate(DETAIL_REFS);
  if (!updated) throw new AppError(409, "This incident was just changed by someone else. Refresh and try again");
  return updated;
}

export async function listIncidents({ status, severity, service, search, page, limit }) {
  const filter = {};
  if (status) filter.status = status;
  if (severity) filter.severity = severity;
  if (service) filter.service = service;
  if (search) filter.title = { $regex: escapeRegex(search), $options: "i" };

  const [items, total] = await Promise.all([
    Incident.find(filter)
      .select("-timeline -description")
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(DETAIL_REFS.slice(0, 3)),
    Incident.countDocuments(filter),
  ]);
  return { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) };
}

export async function getIncident(id) {
  return (await findIncident(id)).populate(DETAIL_REFS);
}

export async function createIncident(input, user) {
  const service = await Service.findOne({ _id: input.service, isActive: true });
  if (!service) throw new AppError(400, "Validation failed", { service: "Service not found or inactive" });

  const timeline = [{ type: "created", user: user._id }];
  if (input.assignee) {
    if (!isAdmin(user) && !sameId(input.assignee, user._id)) {
      throw new AppError(403, "Only admins can assign incidents to other people");
    }
    const assignee = await findAssignee(input.assignee);
    timeline.push({ type: "assignment", to: assignee.name, user: user._id });
  }

  const incident = await Incident.create({ ...input, reporter: user._id, timeline });
  return incident.populate(DETAIL_REFS);
}

export async function changeStatus(id, { status, resolutionNote }, user) {
  const incident = await findIncident(id);

  if (!isAdmin(user) && !sameId(incident.assignee, user._id)) {
    throw new AppError(403, "Only the assignee or an admin can change the status");
  }
  if (!TRANSITIONS[incident.status].includes(status)) {
    throw new AppError(409, `Cannot change status from ${incident.status} to ${status}`);
  }

  const now = new Date();
  const isResolving = status === "resolved";
  return updateIfUnchanged(
    { _id: id, status: incident.status, assignee: incident.assignee },
    {
      $set: { status, ...(isResolving && { resolutionNote, resolvedAt: now }) },
      $push: {
        timeline: {
          type: "status",
          from: incident.status,
          to: status,
          message: isResolving ? resolutionNote : undefined,
          user: user._id,
          at: now,
        },
      },
    }
  );
}

export async function reopenIncident(id, reason, user) {
  const incident = await findIncident(id);

  if (!isAdmin(user)) throw new AppError(403, "Only admins can reopen incidents");
  if (incident.status !== "resolved") throw new AppError(409, "Only resolved incidents can be reopened");

  const now = new Date();
  return updateIfUnchanged(
    { _id: id, status: "resolved" },
    {
      $set: { status: "investigating" },
      $unset: { resolvedAt: 1, resolutionNote: 1 },
      $push: {
        timeline: {
          type: "status",
          from: "resolved",
          to: "investigating",
          message: reason,
          user: user._id,
          at: now,
        },
      },
    }
  );
}

export async function assignIncident(id, assigneeId, user) {
  const incident = await findIncident(id);

  if (incident.status === "resolved") throw new AppError(409, "Resolved incidents cannot be reassigned");
  if (!isAdmin(user)) {
    if (!sameId(assigneeId, user._id)) throw new AppError(403, "Only admins can assign incidents to other people");
    if (incident.assignee) throw new AppError(409, "This incident already has an assignee");
  }
  if (sameId(incident.assignee, assigneeId)) throw new AppError(409, "This person is already the assignee");

  const assignee = await findAssignee(assigneeId);
  return updateIfUnchanged(
    { _id: id, status: incident.status, assignee: incident.assignee },
    {
      $set: { assignee: assignee._id },
      $push: { timeline: { type: "assignment", to: assignee.name, user: user._id } },
    }
  );
}

export async function addComment(id, message, user) {
  const incident = await Incident.findByIdAndUpdate(
    id,
    { $push: { timeline: { type: "comment", message, user: user._id } } },
    { returnDocument: "after", runValidators: true }
  ).populate(DETAIL_REFS);
  if (!incident) throw new AppError(404, "Incident not found");
  return incident;
}
