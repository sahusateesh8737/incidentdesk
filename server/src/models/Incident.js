import mongoose from "mongoose";

export const SEVERITIES = ["low", "medium", "high", "critical"];
export const STATUSES = ["open", "investigating", "resolved"];

const { ObjectId } = mongoose.Schema.Types;

const timelineEntrySchema = new mongoose.Schema({
  type: { type: String, enum: ["created", "status", "assignment", "comment"], required: true },
  message: { type: String, maxlength: 1000 },
  from: String,
  to: String,
  user: { type: ObjectId, ref: "User", required: true },
  at: { type: Date, default: Date.now },
});

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 5, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    service: { type: ObjectId, ref: "Service", required: true, index: true },
    severity: { type: String, enum: SEVERITIES, required: true },
    status: { type: String, enum: STATUSES, default: "open" },
    reporter: { type: ObjectId, ref: "User", required: true },
    assignee: { type: ObjectId, ref: "User", default: null },
    resolutionNote: { type: String, maxlength: 1000 },
    resolvedAt: Date,
    timeline: [timelineEntrySchema],
  },
  { timestamps: true }
);

incidentSchema.index({ status: 1, severity: 1 });
incidentSchema.index({ createdAt: -1 });

export const Incident = mongoose.model("Incident", incidentSchema);
