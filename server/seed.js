// Fills an EMPTY database with sample data. It refuses to touch existing data.
import mongoose from "mongoose";
import { assertEnv, env } from "./src/config/env.js";
import { Incident, SEVERITIES } from "./src/models/Incident.js";
import { Service } from "./src/models/Service.js";
import { User } from "./src/models/User.js";
import { hashPassword } from "./src/services/authService.js";

const HOUR = 60 * 60 * 1000;
const SERVICES = [
  ["Payments API", "Handles checkout and refunds"],
  ["Auth Service", "Login and sessions"],
  ["Web App", "Customer-facing website"],
  ["Email Worker", "Sends transactional email"],
];
const TITLES = [
  [0, "Payments failing at checkout"], [1, "Login requests timing out"], [2, "Homepage loads slowly"],
  [3, "Password reset emails delayed"], [0, "Refund requests return an error"], [2, "Images missing on product page"],
  [0, "Duplicate charge reported"], [1, "Users logged out unexpectedly"], [2, "Search returns no results"],
  [0, "High latency on card payments"], [3, "Order emails sent twice"], [2, "Broken layout on mobile"],
  [1, "Two-factor codes rejected"], [0, "Payment webhook not received"], [2, "Error page after sign up"],
  [3, "Email queue is growing"], [0, "Currency shown incorrectly"], [1, "Slow login at peak hours"],
];

function buildIncident([serviceIndex, title], index, services, [admin, ...members]) {
  const status = ["resolved", "investigating", "open"][index % 3];
  const reporter = members[index % 2];
  const assignee = status === "open" ? null : members[(index + 1) % 2];
  const createdAt = new Date(Date.now() - (index + 1) * 20 * HOUR);
  const after = (hours) => new Date(createdAt.getTime() + hours * HOUR);

  const incident = {
    title,
    description: `${title}. Reported by the support team after several customer messages.`,
    service: services[serviceIndex]._id,
    severity: SEVERITIES[(index * 3 + 3) % 4],
    status,
    reporter: reporter._id,
    assignee: assignee?._id ?? null,
    createdAt,
    timeline: [{ type: "created", user: reporter._id, at: createdAt }],
  };
  if (assignee) {
    incident.timeline.push(
      { type: "assignment", to: assignee.name, user: admin._id, at: after(0.5) },
      { type: "status", from: "open", to: "investigating", user: assignee._id, at: after(1) }
    );
  }
  if (status === "resolved") {
    incident.resolvedAt = after(2 + (index % 5));
    incident.resolutionNote = "Found the cause and deployed a fix.";
    incident.timeline.push({
      type: "status", from: "investigating", to: "resolved",
      message: incident.resolutionNote, user: assignee._id, at: incident.resolvedAt,
    });
  }
  return incident;
}

async function seed() {
  assertEnv();
  const password = process.env.SEED_PASSWORD;
  if (!password || password.length < 8) throw new Error("Set SEED_PASSWORD (at least 8 characters) in .env");

  await mongoose.connect(env.mongoUri);
  const existing = await Promise.all([User, Service, Incident].map((model) => model.countDocuments()));
  if (existing.some(Boolean)) throw new Error("The database is not empty, so nothing was changed");

  const passwordHash = await hashPassword(password);
  const users = await User.create([
    { name: "Admin", email: process.env.SEED_ADMIN_EMAIL || "admin@example.com", passwordHash, role: "admin" },
    { name: "Asha", email: "asha@example.com", passwordHash },
    { name: "Ravi", email: "ravi@example.com", passwordHash },
  ]);
  const services = await Service.create(SERVICES.map(([name, description]) => ({ name, description })));
  await Incident.create(TITLES.map((row, index) => buildIncident(row, index, services, users)));
  console.log(`Added ${users.length} users, ${services.length} services and ${TITLES.length} incidents`);
  console.log(`Log in as: ${users.map((user) => user.email).join(", ")}`);
}

try {
  await seed();
} catch (err) {
  console.error("Seed failed:", err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
