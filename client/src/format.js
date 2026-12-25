export const SEVERITIES = ["critical", "high", "medium", "low"];
export const STATUSES = ["open", "investigating", "resolved"];

export const capitalize = (value) => value.charAt(0).toUpperCase() + value.slice(1);

export const formatDate = (value) =>
  new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export function formatDuration(ms) {
  if (ms == null) return "–";
  const minutes = Math.round(ms / 60000);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ${minutes % 60}m`;
  return `${Math.floor(hours / 24)}d ${hours % 24}h`;
}
