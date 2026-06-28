import type { Category, Citizen, Hotspot, Issue, Severity } from "../types";

export const CATEGORY_META: Record<
  Category,
  { color: string; bg: string; icon: string; dept: string }
> = {
  Pothole: { color: "#b45309", bg: "#fef3c7", icon: "🕳️", dept: "Roads & Infrastructure" },
  "Water Leakage": { color: "#0369a1", bg: "#e0f2fe", icon: "💧", dept: "Water Supply Board" },
  Streetlight: { color: "#7c3aed", bg: "#ede9fe", icon: "💡", dept: "Electrical Dept." },
  "Waste Management": { color: "#15803d", bg: "#dcfce7", icon: "🗑️", dept: "Sanitation Dept." },
  Drainage: { color: "#0f766e", bg: "#ccfbf1", icon: "🌊", dept: "Drainage & Sewerage" },
  Other: { color: "#475569", bg: "#e2e8f0", icon: "📌", dept: "Municipal Helpdesk" },
};

export const SEVERITY_META: Record<Severity, { color: string; bg: string }> = {
  Low: { color: "#15803d", bg: "#dcfce7" },
  Medium: { color: "#b45309", bg: "#fef3c7" },
  High: { color: "#c2410c", bg: "#ffedd5" },
  Critical: { color: "#b91c1c", bg: "#fee2e2" },
};

// Centered on Bengaluru (Koramangala area) for the demo.
export const MAP_CENTER = { lat: 12.9352, lng: 77.6245 };

export const CURRENT_CITIZEN: Citizen = {
  name: "Aarav Sharma",
  points: 1240,
  reports: 18,
  resolved: 11,
  badge: "Civic Champion",
};

export const MOCK_ISSUES: Issue[] = [
  {
    id: "CP-2041",
    title: "Large pothole near Sony World junction",
    description:
      "Deep pothole in the left lane causing two-wheelers to swerve into traffic. Worsens after rain.",
    category: "Pothole",
    severity: "High",
    status: "Dispatched",
    lat: 12.9345,
    lng: 77.6212,
    address: "80 Ft Rd, Koramangala 4th Block",
    ward: "Ward 151 — Koramangala",
    department: "Roads & Infrastructure",
    reportedBy: "Aarav Sharma",
    reportedAt: "2026-06-27T08:12:00Z",
    upvotes: 34,
    confirmations: 9,
    slaDueAt: "2026-06-30T08:12:00Z",
    steps: [
      { agent: "Triage Agent", action: "Classified report", detail: "Detected 'Pothole' from photo with 0.94 confidence; severity High (road-width crack + depth).", at: "2026-06-27T08:12:20Z", tool: "Gemini" },
      { agent: "Verification Agent", action: "Validated location", detail: "Reverse-geocoded GPS to 80 Ft Rd; matched against 2 nearby reports — not a duplicate.", at: "2026-06-27T08:12:45Z", tool: "Google Maps" },
      { agent: "Dispatch Agent", action: "Filed complaint", detail: "Routed to Roads & Infrastructure (Ward 151); drafted & emailed official complaint with photo + map link.", at: "2026-06-27T08:13:10Z", tool: "Gemini" },
      { agent: "Tracking Agent", action: "SLA set", detail: "72-hour resolution SLA started; citizen subscribed to status push.", at: "2026-06-27T08:13:12Z", tool: "FCM" },
    ],
  },
  {
    id: "CP-2038",
    title: "Streetlight out for 5 days on 5th Block",
    description: "Entire stretch dark at night, safety concern for women returning home.",
    category: "Streetlight",
    severity: "Medium",
    status: "In Progress",
    lat: 12.9378,
    lng: 77.6271,
    address: "5th Block, Koramangala",
    ward: "Ward 151 — Koramangala",
    department: "Electrical Dept.",
    reportedBy: "Priya Nair",
    reportedAt: "2026-06-25T19:40:00Z",
    upvotes: 21,
    confirmations: 14,
    slaDueAt: "2026-06-29T19:40:00Z",
    steps: [
      { agent: "Triage Agent", action: "Classified report", detail: "Category 'Streetlight'; severity Medium escalated due to safety keyword in description.", at: "2026-06-25T19:40:18Z", tool: "Gemini" },
      { agent: "Verification Agent", action: "Community verified", detail: "14 residents confirmed; grounded against BBMP ward boundary.", at: "2026-06-25T20:05:00Z", tool: "Google Search" },
      { agent: "Dispatch Agent", action: "Filed complaint", detail: "Routed to Electrical Dept.; ticket EL-7782 acknowledged.", at: "2026-06-25T20:06:00Z", tool: "Gemini" },
      { agent: "Tracking Agent", action: "Status update", detail: "Dept marked 'In Progress' — replacement crew scheduled.", at: "2026-06-27T11:00:00Z", tool: "Firestore" },
    ],
  },
  {
    id: "CP-2033",
    title: "Overflowing garbage bin attracting strays",
    description: "Bin not cleared in a week, spilling onto footpath near school.",
    category: "Waste Management",
    severity: "High",
    status: "Verified",
    lat: 12.9321,
    lng: 77.6288,
    address: "1st Block, near National Public School",
    ward: "Ward 151 — Koramangala",
    department: "Sanitation Dept.",
    reportedBy: "Mohammed Iqbal",
    reportedAt: "2026-06-27T06:30:00Z",
    upvotes: 12,
    confirmations: 5,
    slaDueAt: "2026-06-29T06:30:00Z",
    steps: [
      { agent: "Triage Agent", action: "Classified report", detail: "Category 'Waste Management'; flagged proximity to school as priority.", at: "2026-06-27T06:30:22Z", tool: "Gemini" },
      { agent: "Verification Agent", action: "Validated location", detail: "Confirmed sanitation zone; 5 community confirmations.", at: "2026-06-27T07:10:00Z", tool: "Google Maps" },
    ],
  },
  {
    id: "CP-2049",
    title: "Water pipeline leak flooding the road",
    description: "Continuous leak for 2 days, drinking water being wasted and road damaged.",
    category: "Water Leakage",
    severity: "Critical",
    status: "Resolved",
    lat: 12.9401,
    lng: 77.6233,
    address: "6th Block Main Rd, Koramangala",
    ward: "Ward 151 — Koramangala",
    department: "Water Supply Board",
    reportedBy: "Sneha Reddy",
    reportedAt: "2026-06-23T09:15:00Z",
    upvotes: 47,
    confirmations: 22,
    slaDueAt: "2026-06-24T09:15:00Z",
    steps: [
      { agent: "Triage Agent", action: "Classified report", detail: "Category 'Water Leakage'; severity Critical (continuous flow + road damage).", at: "2026-06-23T09:15:14Z", tool: "Gemini" },
      { agent: "Verification Agent", action: "Validated + deduped", detail: "Merged 3 duplicate reports into this one; 22 confirmations.", at: "2026-06-23T09:30:00Z", tool: "Google Maps" },
      { agent: "Dispatch Agent", action: "Priority dispatch", detail: "Escalated to Water Supply Board emergency line; ticket WS-3391.", at: "2026-06-23T09:31:00Z", tool: "Gemini" },
      { agent: "Resolution Agent", action: "Verified fix", detail: "Compared before/after photos — leak sealed, road dry. Marked Resolved with 0.91 confidence.", at: "2026-06-24T15:20:00Z", tool: "Gemini" },
    ],
  },
  {
    id: "CP-2052",
    title: "Clogged drain causing waterlogging",
    description: "Storm drain blocked with silt, water stagnating near bus stop.",
    category: "Drainage",
    severity: "Medium",
    status: "Triaged",
    lat: 12.9309,
    lng: 77.6204,
    address: "7th Block, near bus depot",
    ward: "Ward 151 — Koramangala",
    department: "Drainage & Sewerage",
    reportedBy: "Aarav Sharma",
    reportedAt: "2026-06-28T05:50:00Z",
    upvotes: 6,
    confirmations: 2,
    slaDueAt: "2026-07-01T05:50:00Z",
    steps: [
      { agent: "Triage Agent", action: "Classified report", detail: "Category 'Drainage'; severity Medium; monsoon-risk tag added.", at: "2026-06-28T05:50:19Z", tool: "Gemini" },
    ],
  },
];

/** Predictive hotspot insights produced by the Insights Agent (mock). */
export const HOTSPOTS: Hotspot[] = [
  { area: "80 Ft Rd, 4th Block", risk: "High", reason: "3 potholes in 200m + monsoon forecast", category: "Pothole" as Category },
  { area: "6th Block Main Rd", risk: "Medium", reason: "Recurring pipeline leaks (3 in 60 days)", category: "Water Leakage" as Category },
  { area: "1st Block School Zone", risk: "Medium", reason: "Waste pickups missed 2 weeks running", category: "Waste Management" as Category },
];
