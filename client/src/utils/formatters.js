export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatFileSize(bytes) {
  if (!bytes && bytes !== 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDelta(delta, unit = "") {
  if (delta === null || delta === undefined || Number.isNaN(Number(delta))) return "—";
  const num = Number(delta);
  const sign = num > 0 ? "+" : "";
  return `${sign}${num.toFixed(2).replace(/\.00$/, "")}${unit ? ` ${unit}` : ""}`;
}
