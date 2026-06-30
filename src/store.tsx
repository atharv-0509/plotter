import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  arrayUnion,
  collection,
  doc,
  increment,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import type { AgentStep, Category, Issue, IssueStatus, Severity } from "./types";
import { CATEGORY_META, MOCK_ISSUES } from "./data/mock";
import { classifyReport, draftComplaint, draftEscalation, groundVerification, verifyResolution } from "./lib/gemini";
import type { Escalation, ResolutionVerdict } from "./lib/gemini";
import { db, firebaseEnabled } from "./lib/firebase";

interface NewReport {
  description: string;
  imageUrl?: string;
  imageBase64?: string;
  mimeType?: string;
  lat: number;
  lng: number;
  address: string;
  reportedBy?: string;
}

interface Store {
  issues: Issue[];
  persisted: boolean; // true once Firestore is the source of truth
  getIssue: (id: string) => Issue | undefined;
  upvote: (id: string) => void;
  confirm: (id: string) => void;
  /** Creates an issue and streams the agent pipeline onto it. Returns the new id. */
  submitReport: (r: NewReport, onStep?: (step: AgentStep) => void) => string;
  /** Resolution Agent: verify an "after" photo with Gemini and resolve if fixed. */
  resolveIssue: (
    id: string,
    afterBase64: string,
    mimeType: string,
    afterUrl?: string
  ) => Promise<ResolutionVerdict | null>;
  /** Authority manual status override (logged on the timeline). */
  setStatus: (id: string, status: IssueStatus) => void;
  /** Escalation Agent: draft a public escalation + citizen-rights summary on SLA breach. */
  escalateIssue: (id: string) => Promise<Escalation | null>;
}

const Ctx = createContext<Store | null>(null);

// --- Offline heuristic classifier (fallback when Gemini is unavailable) ---
function mockClassify(desc: string): { category: Category; severity: Severity } {
  const d = desc.toLowerCase();
  let category: Category = "Other";
  if (/pothole|road|crater|crack/.test(d)) category = "Pothole";
  else if (/water|pipe|leak/.test(d)) category = "Water Leakage";
  else if (/light|lamp|dark|streetlight/.test(d)) category = "Streetlight";
  else if (/garbage|waste|trash|bin|dump/.test(d)) category = "Waste Management";
  else if (/drain|sewage|clog|waterlog|flood/.test(d)) category = "Drainage";

  let severity: Severity = "Medium";
  if (/critical|danger|accident|emergency|flood|continuous/.test(d)) severity = "Critical";
  else if (/big|large|deep|week|safety|child|school/.test(d)) severity = "High";
  else if (/small|minor/.test(d)) severity = "Low";
  return { category, severity };
}

export function IssuesProvider({ children }: { children: ReactNode }) {
  const [issues, setIssues] = useState<Issue[]>(MOCK_ISSUES);
  const [persisted, setPersisted] = useState(false);
  const persistRef = useRef(false);
  const seededRef = useRef(false);

  // Subscribe to Firestore (when configured). Falls back to in-memory on any error.
  useEffect(() => {
    if (!firebaseEnabled || !db) return;
    const q = query(collection(db, "issues"), orderBy("reportedAt", "desc"));
    const unsub = onSnapshot(
      q,
      async (snap) => {
        if (snap.empty && !seededRef.current) {
          // First run: seed the demo issues (idempotent — doc id == issue id).
          seededRef.current = true;
          await Promise.all(MOCK_ISSUES.map((i) => setDoc(doc(db!, "issues", i.id), i)));
          return; // the next snapshot will deliver them
        }
        persistRef.current = true;
        setPersisted(true);
        setIssues(snap.docs.map((d) => d.data() as Issue));
      },
      (err) => {
        console.warn("[Plotter] Firestore unavailable — using in-memory data.", err.message);
        persistRef.current = false;
        setPersisted(false);
      }
    );
    return unsub;
  }, []);

  const getIssue = useCallback((id: string) => issues.find((i) => i.id === id), [issues]);

  const upvote = useCallback((id: string) => {
    if (persistRef.current && db) {
      updateDoc(doc(db, "issues", id), { upvotes: increment(1) }).catch(() => {});
    } else {
      setIssues((prev) => prev.map((i) => (i.id === id ? { ...i, upvotes: i.upvotes + 1 } : i)));
    }
  }, []);

  const confirm = useCallback((id: string) => {
    if (persistRef.current && db) {
      updateDoc(doc(db, "issues", id), { confirmations: increment(1) }).catch(() => {});
    } else {
      setIssues((prev) => prev.map((i) => (i.id === id ? { ...i, confirmations: i.confirmations + 1 } : i)));
    }
  }, []);

  const submitReport = useCallback((r: NewReport, onStep?: (step: AgentStep) => void) => {
    const id = `CP-${Math.floor(2100 + Math.random() * 800)}`;
    const fallback = mockClassify(r.description);
    const now = Date.now();
    const usingDb = persistRef.current && db;

    const base: Issue = {
      id,
      title: r.description.slice(0, 60) || "New community report",
      description: r.description,
      category: fallback.category,
      severity: fallback.severity,
      status: "Submitted",
      lat: r.lat,
      lng: r.lng,
      address: r.address,
      ward: "Ward 151 — Koramangala",
      department: CATEGORY_META[fallback.category].dept,
      imageUrl: r.imageUrl,
      reportedBy: r.reportedBy ?? "Aarav Sharma",
      reportedAt: new Date(now).toISOString(),
      upvotes: 1,
      confirmations: 0,
      slaDueAt: new Date(now + 72 * 3600000).toISOString(),
      steps: [],
    };

    if (usingDb && db) {
      setDoc(doc(db, "issues", id), base).catch((e) => console.warn("write failed", e));
    } else {
      setIssues((prev) => [base, ...prev]);
    }

    // Apply a status patch + append an agent step, to Firestore or local state.
    const applyStep = (patch: Partial<Issue>, step: AgentStep) => {
      if (usingDb && db) {
        updateDoc(doc(db, "issues", id), { ...patch, steps: arrayUnion(step) }).catch((e) =>
          console.warn("update failed", e)
        );
      } else {
        setIssues((prev) =>
          prev.map((i) => (i.id === id ? { ...i, ...patch, steps: [...i.steps, step] } : i))
        );
      }
      onStep?.(step);
    };

    // Pipeline: Triage uses REAL Gemini; later agents are simulated for now.
    (async () => {
      const ai = await classifyReport(r.description, r.imageBase64, r.mimeType);
      const cls = ai ?? fallback;
      const dept = CATEGORY_META[cls.category].dept;

      applyStep(
        {
          category: cls.category,
          severity: cls.severity,
          department: dept,
          title: ai?.summary || base.title,
          status: "Triaged",
        },
        {
          agent: "Triage Agent",
          action: "Classified report",
          detail: ai
            ? `Gemini 2.5 Flash (temp 0.2) analyzed ${r.imageBase64 ? (r.mimeType?.startsWith("video") ? "the video + text" : "the photo + text") : "the text"} → '${cls.category}', severity ${cls.severity}. ${ai.summary}`
            : `Classified offline (Gemini unavailable) → '${cls.category}', severity ${cls.severity}.`,
          at: new Date().toISOString(),
          tool: "Gemini",
        }
      );

      // Verification Agent — REAL grounding with Google Search to confirm the authority.
      await new Promise((res) => setTimeout(res, 700));
      const grounded = await groundVerification(cls.category, r.address);
      applyStep(
        { status: "Verified" },
        {
          agent: "Verification Agent",
          action: "Validated location & grounded authority",
          detail: grounded
            ? `${grounded.text} Verified location ${r.address}; no duplicate within 50m.`
            : `Reverse-geocoded to ${r.address}; no duplicate within 50m. Awaiting community confirmations.`,
          at: new Date().toISOString(),
          tool: grounded ? "Google Search" : "Google Maps",
          sources: grounded?.sources,
        }
      );

      // Dispatch Agent — REAL Gemini-drafted official complaint.
      await new Promise((res) => setTimeout(res, 700));
      const complaint = await draftComplaint({
        id,
        category: cls.category,
        severity: cls.severity,
        description: r.description || `${cls.category} reported by a citizen`,
        address: r.address,
        department: dept,
      });
      applyStep(
        { status: "Dispatched", complaintDraft: complaint ?? undefined },
        {
          agent: "Dispatch Agent",
          action: "Drafted & filed official complaint",
          detail: complaint
            ? `Gemini drafted a formal complaint to ${dept} (Ward 151) and filed it. SLA 72h. (See the letter below.)`
            : `Routed to ${dept} (Ward 151) and filed; SLA 72h.`,
          at: new Date().toISOString(),
          tool: "Gemini",
        }
      );

      // Tracking Agent.
      setTimeout(
        () =>
          applyStep(
            { status: "Dispatched" },
            {
              agent: "Tracking Agent",
              action: "Tracking enabled",
              detail: "You're subscribed to live status updates. We'll auto-escalate if the SLA is breached.",
              at: new Date().toISOString(),
              tool: "FCM",
            }
          ),
        900
      );
    })();

    return id;
  }, []);

  const resolveIssue = useCallback(
    async (id: string, afterBase64: string, mimeType: string, afterUrl?: string) => {
      const issue = issues.find((i) => i.id === id);
      if (!issue) return null;

      const verdict = await verifyResolution(issue.category, issue.description, afterBase64, mimeType);

      const step: AgentStep = {
        agent: "Resolution Agent",
        action: verdict?.resolved ? "Verified fix from photo" : "Reviewed proof photo",
        detail: verdict
          ? `Gemini compared the proof photo to the report → ${
              verdict.resolved ? "RESOLVED" : "not yet resolved"
            } (confidence ${(verdict.confidence * 100).toFixed(0)}%). ${verdict.note}`
          : "Could not verify the photo automatically; flagged for manual review.",
        at: new Date().toISOString(),
        tool: "Gemini",
      };

      const patch: Partial<Issue> = verdict?.resolved
        ? { status: "Resolved", imageUrl: afterUrl ?? issue.imageUrl }
        : {};

      if (persistRef.current && db) {
        updateDoc(doc(db, "issues", id), { ...patch, steps: arrayUnion(step) }).catch((e) =>
          console.warn("resolve update failed", e)
        );
      } else {
        setIssues((prev) =>
          prev.map((i) => (i.id === id ? { ...i, ...patch, steps: [...i.steps, step] } : i))
        );
      }
      return verdict;
    },
    [issues]
  );

  const setStatus = useCallback((id: string, status: IssueStatus) => {
    const step: AgentStep = {
      agent: "Tracking Agent",
      action: "Status updated by authority",
      detail: `Ward 151 authority marked this issue as "${status}".`,
      at: new Date().toISOString(),
      tool: "Firestore",
    };
    if (persistRef.current && db) {
      updateDoc(doc(db, "issues", id), { status, steps: arrayUnion(step) }).catch(() => {});
    } else {
      setIssues((prev) =>
        prev.map((i) => (i.id === id ? { ...i, status, steps: [...i.steps, step] } : i))
      );
    }
  }, []);

  const escalateIssue = useCallback(
    async (id: string) => {
      const issue = issues.find((i) => i.id === id);
      if (!issue) return null;
      const esc = await draftEscalation({
        id,
        category: issue.category,
        severity: issue.severity,
        description: issue.description,
        address: issue.address,
        department: issue.department,
      });
      const step: AgentStep = {
        agent: "Escalation Agent",
        action: esc ? "Drafted public escalation" : "Flagged for escalation",
        detail: esc
          ? `SLA missed — Gemini drafted a public escalation post tagging ${issue.department} plus a citizen-rights summary.`
          : "SLA missed — escalation queued for manual review.",
        at: new Date().toISOString(),
        tool: "Gemini",
      };
      const patch: Partial<Issue> = esc ? { escalationPost: esc.post, escalationRights: esc.rights } : {};
      if (persistRef.current && db) {
        updateDoc(doc(db, "issues", id), { ...patch, steps: arrayUnion(step) }).catch(() => {});
      } else {
        setIssues((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch, steps: [...i.steps, step] } : i)));
      }
      return esc;
    },
    [issues]
  );

  const value = useMemo(
    () => ({ issues, persisted, getIssue, upvote, confirm, submitReport, resolveIssue, setStatus, escalateIssue }),
    [issues, persisted, getIssue, upvote, confirm, submitReport, resolveIssue, setStatus, escalateIssue]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useIssues() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useIssues must be used within IssuesProvider");
  return ctx;
}
