export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.round(diff / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.round(hr / 24);
  return `${day}d ago`;
}

export function slaLabel(dueIso: string, status: string): { text: string; tone: "ok" | "warn" | "late" | "done" } {
  if (status === "Resolved") return { text: "Resolved", tone: "done" };
  const diff = new Date(dueIso).getTime() - Date.now();
  const hr = Math.round(diff / 3600000);
  if (hr < 0) return { text: `${Math.abs(hr)}h overdue`, tone: "late" };
  if (hr < 12) return { text: `${hr}h to SLA`, tone: "warn" };
  return { text: `${hr}h to SLA`, tone: "ok" };
}
