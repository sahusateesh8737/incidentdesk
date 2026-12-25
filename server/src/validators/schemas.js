import { z } from "zod";
import { SEVERITIES, STATUSES } from "../models/Incident.js";

const objectId = (label) => z.string(`${label} is required`).regex(/^[a-f\d]{24}$/i, `${label} is not valid`);

const text = (label, min, max) =>
  z
    .string(`${label} is required`)
    .trim()
    .min(1, `${label} is required`)
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`);

const email = z.string("Email is required").trim().toLowerCase().pipe(z.email("Enter a valid email"));

export const idParams = z.object({ id: objectId("ID") });

// Unknown keys such as "role" are stripped by z.object.
export const registerBody = z.object({
  name: text("Name", 2, 50),
  email,
  password: z
    .string("Password is required")
    .min(8, "Password must be at least 8 characters")
    // bcrypt ignores everything after 72 bytes
    .refine((value) => Buffer.byteLength(value) <= 72, "Password is too long"),
});

export const loginBody = z.object({
  email,
  password: z.string("Password is required").min(1, "Password is required"),
});

export const createServiceBody = z.object({
  name: text("Name", 2, 60),
  description: z.string().trim().max(300, "Description must be at most 300 characters").default(""),
});

export const updateServiceBody = z
  .object({
    name: text("Name", 2, 60).optional(),
    description: z.string().trim().max(300, "Description must be at most 300 characters").optional(),
    isActive: z.boolean().optional(),
  })
  .refine((body) => Object.keys(body).length > 0, "Provide at least one field to update");

export const createIncidentBody = z.object({
  title: text("Title", 5, 120),
  description: text("Description", 1, 2000),
  service: objectId("Service"),
  severity: z.enum(SEVERITIES, "Choose a severity"),
  assignee: objectId("Assignee").nullish(),
});

export const listIncidentsQuery = z.object({
  status: z.enum(STATUSES).optional(),
  severity: z.enum(SEVERITIES).optional(),
  service: objectId("Service").optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const changeStatusBody = z
  .object({
    status: z.enum(STATUSES, "Choose a valid status"),
    resolutionNote: z.string().trim().max(1000, "Resolution note must be at most 1000 characters").optional(),
  })
  .refine((body) => body.status !== "resolved" || body.resolutionNote, {
    path: ["resolutionNote"],
    message: "A resolution note is required",
  });

export const reopenBody = z.object({ reason: text("Reason", 1, 1000) });

export const assignBody = z.object({ assignee: objectId("Assignee") });

export const commentBody = z.object({ message: text("Comment", 1, 1000) });
