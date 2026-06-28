import type { Issue } from "../types";

export interface CivicStats {
  name: string;
  reports: number;
  resolved: number;
  upvotes: number;
  points: number;
}

/** Points: 50 per report, 150 per resolved issue, 2 per upvote earned. */
function pointsFor(s: { reports: number; resolved: number; upvotes: number }) {
  return s.reports * 50 + s.resolved * 150 + s.upvotes * 2;
}

export function leaderboard(issues: Issue[]): CivicStats[] {
  const m = new Map<string, { reports: number; resolved: number; upvotes: number }>();
  for (const i of issues) {
    const e = m.get(i.reportedBy) ?? { reports: 0, resolved: 0, upvotes: 0 };
    e.reports += 1;
    if (i.status === "Resolved") e.resolved += 1;
    e.upvotes += i.upvotes;
    m.set(i.reportedBy, e);
  }
  return [...m.entries()]
    .map(([name, s]) => ({ name, ...s, points: pointsFor(s) }))
    .sort((a, b) => b.points - a.points);
}

export function statsFor(issues: Issue[], name: string): { stats: CivicStats; rank: number } {
  const board = leaderboard(issues);
  const idx = board.findIndex((r) => r.name === name);
  const stats = idx >= 0 ? board[idx] : { name, reports: 0, resolved: 0, upvotes: 0, points: 0 };
  return { stats, rank: idx >= 0 ? idx + 1 : board.length + 1 };
}

export function badgeFor(points: number): string {
  if (points >= 1000) return "Civic Champion";
  if (points >= 500) return "Civic Star";
  if (points >= 200) return "Active Citizen";
  return "New Changemaker";
}
