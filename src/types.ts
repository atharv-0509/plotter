export type Category =
  | "Pothole"
  | "Water Leakage"
  | "Streetlight"
  | "Waste Management"
  | "Drainage"
  | "Other";

export type Severity = "Low" | "Medium" | "High" | "Critical";

export type IssueStatus =
  | "Submitted"
  | "Triaged"
  | "Verified"
  | "Dispatched"
  | "In Progress"
  | "Resolved";

/** A single step produced by the agent pipeline, shown on the issue timeline. */
export interface AgentStep {
  agent:
    | "Intake Agent"
    | "Triage Agent"
    | "Verification Agent"
    | "Dispatch Agent"
    | "Tracking Agent"
    | "Resolution Agent"
    | "Insights Agent"
    | "Escalation Agent";
  action: string;
  detail: string;
  at: string; // ISO timestamp
  /** Which Google tool the agent used for this step (for transparency / grounding). */
  tool?: "Gemini" | "Google Maps" | "Google Search" | "Firestore" | "FCM";
  /** Grounding citations (e.g. from Grounding with Google Search). */
  sources?: { title: string; uri: string }[];
}

export interface Issue {
  id: string;
  title: string;
  description: string;
  category: Category;
  severity: Severity;
  status: IssueStatus;
  lat: number;
  lng: number;
  address: string;
  ward: string;
  department: string;
  imageUrl?: string;
  reportedBy: string;
  reportedAt: string; // ISO
  upvotes: number;
  confirmations: number; // community verifications
  duplicateOf?: string;
  slaDueAt: string; // ISO
  /** Official complaint letter drafted by the Dispatch Agent (Gemini). */
  complaintDraft?: string;
  /** Public escalation post + citizen-rights summary drafted by the Escalation Agent. */
  escalationPost?: string;
  escalationRights?: string;
  steps: AgentStep[];
}

export interface Hotspot {
  area: string;
  risk: "Low" | "Medium" | "High";
  reason: string;
  category: Category;
}

export interface Citizen {
  name: string;
  points: number;
  reports: number;
  resolved: number;
  badge: string;
}
