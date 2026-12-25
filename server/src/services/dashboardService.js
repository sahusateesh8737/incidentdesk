import { Incident, SEVERITIES, STATUSES } from "../models/Incident.js";

const toCounts = (keys, rows) => {
  const counts = Object.fromEntries(keys.map((key) => [key, 0]));
  for (const row of rows) counts[row._id] = row.count;
  return counts;
};

export async function getDashboard() {
  const [byStatus, unresolvedBySeverity, resolution, topServices] = await Promise.all([
    Incident.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Incident.aggregate([
      { $match: { status: { $ne: "resolved" } } },
      { $group: { _id: "$severity", count: { $sum: 1 } } },
    ]),
    Incident.aggregate([
      { $match: { status: "resolved" } },
      { $group: { _id: null, avgMs: { $avg: { $subtract: ["$resolvedAt", "$createdAt"] } } } },
    ]),
    Incident.aggregate([
      { $group: { _id: "$service", count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: 5 },
      { $lookup: { from: "services", localField: "_id", foreignField: "_id", as: "service" } },
      { $unwind: "$service" },
      { $project: { name: "$service.name", count: 1 } },
    ]),
  ]);

  return {
    byStatus: toCounts(STATUSES, byStatus),
    unresolvedBySeverity: toCounts(SEVERITIES, unresolvedBySeverity),
    avgResolutionMs: resolution[0]?.avgMs ?? null,
    topServices,
  };
}
