import { useRef, useState } from "react";
import { Bot, Camera, Check, CheckCircle2, Copy, FileText, Mail, MapPin, Megaphone, ScanSearch, Share2, ThumbsUp } from "lucide-react";
import type { Issue } from "../types";
import type { ResolutionVerdict } from "../lib/gemini";
import { CATEGORY_META, SEVERITY_META } from "../data/mock";
import { slaLabel } from "../lib/format";
import AgentTimeline from "./AgentTimeline";
import { useIssues } from "../store";
import { useToast } from "../lib/toast";

const STAGES: Issue["status"][] = [
  "Submitted",
  "Triaged",
  "Verified",
  "Dispatched",
  "In Progress",
  "Resolved",
];

export default function IssueDetail({ issue }: { issue: Issue }) {
  const { upvote, confirm, resolveIssue, escalateIssue } = useIssues();
  const toast = useToast();
  const cat = CATEGORY_META[issue.category];
  const sev = SEVERITY_META[issue.severity];
  const sla = slaLabel(issue.slaDueAt, issue.status);
  const stageIdx = STAGES.indexOf(issue.status);

  const proofRef = useRef<HTMLInputElement>(null);
  const [verifying, setVerifying] = useState(false);
  const [verdict, setVerdict] = useState<ResolutionVerdict | null>(null);
  const [escalating, setEscalating] = useState(false);

  async function onEscalate() {
    setEscalating(true);
    const e = await escalateIssue(issue.id);
    setEscalating(false);
    toast(e ? "Escalation drafted by Gemini" : "Couldn't draft — try again", e ? "success" : "warn");
  }

  function onProof(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    const reader = new FileReader();
    reader.onload = async () => {
      const b64 = (reader.result as string).split(",")[1];
      setVerifying(true);
      setVerdict(null);
      const v = await resolveIssue(issue.id, b64, f.type || "image/jpeg", url);
      setVerdict(v);
      setVerifying(false);
      if (v?.resolved) toast("Fix verified by Gemini — issue resolved! 🎉");
      else if (v) toast("Not resolved yet — try a clearer photo", "warn");
    };
    reader.readAsDataURL(f);
  }

  return (
    <div className="space-y-4">
      {issue.imageUrl && (
        <img src={issue.imageUrl} alt="" className="h-48 w-full rounded-2xl object-cover ring-1 ring-black/5" />
      )}

      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip" style={{ background: cat.bg, color: cat.color }}>
            {cat.icon} {issue.category}
          </span>
          <span className="chip" style={{ background: sev.bg, color: sev.color }}>
            {issue.severity}
          </span>
          <span className="chip bg-brand-50 text-brand-700">{issue.id}</span>
        </div>
        <h2 className="mt-2 text-lg font-extrabold text-ink">{issue.title}</h2>
        <p className="mt-1 text-sm text-muted">{issue.description}</p>
        <div className="mt-2 flex items-center gap-1 text-xs text-muted">
          <MapPin className="h-3.5 w-3.5" /> {issue.address} · {issue.ward}
        </div>
      </div>

      {/* Status tracker */}
      <div className="card">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm font-bold text-ink">Resolution progress</span>
          <span
            className={`chip ${
              sla.tone === "late"
                ? "bg-red-50 text-red-700"
                : sla.tone === "done"
                ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-700"
            }`}
          >
            {sla.text}
          </span>
        </div>
        <div className="flex items-center">
          {STAGES.map((st, i) => (
            <div key={st} className="flex flex-1 items-center last:flex-none">
              <div className="flex flex-col items-center">
                <span
                  className={`grid h-6 w-6 place-items-center rounded-full text-[11px] font-bold ${
                    i <= stageIdx ? "bg-brand-600 text-white" : "bg-gray-200 text-gray-500"
                  }`}
                >
                  {i < stageIdx ? <Check className="h-3.5 w-3.5" /> : i + 1}
                </span>
              </div>
              {i < STAGES.length - 1 && (
                <div className={`h-1 flex-1 ${i < stageIdx ? "bg-brand-600" : "bg-gray-200"}`} />
              )}
            </div>
          ))}
        </div>
        <div className="mt-2 text-center text-xs font-semibold text-ink">{issue.status}</div>
        <div className="mt-1 text-center text-[11px] text-muted">
          Handling dept: {issue.department}
        </div>
      </div>

      {/* AI-drafted official complaint (Dispatch Agent) */}
      {issue.complaintDraft && (
        <div className="card">
          <div className="mb-2 flex items-center gap-2">
            <FileText className="h-4 w-4 text-brand-600" />
            <span className="text-sm font-bold text-ink">Filed complaint</span>
            <span className="chip bg-brand-50 text-brand-700">drafted by Gemini</span>
          </div>
          <pre className="whitespace-pre-wrap rounded-xl bg-gray-50 p-3 text-[13px] leading-snug text-ink/90 ring-1 ring-black/5">
{issue.complaintDraft}
          </pre>
          <a
            href={`mailto:bbmp.ward151@example.gov.in?subject=${encodeURIComponent(
              `Civic complaint ${issue.id} — ${issue.category}`
            )}&body=${encodeURIComponent(issue.complaintDraft)}`}
            className="btn-ghost mt-2 w-full"
          >
            <Mail className="h-4 w-4" /> Open in email to {issue.department}
          </a>
        </div>
      )}

      {/* Community actions */}
      <div className="grid grid-cols-2 gap-3">
        <button
          className="btn-ghost"
          onClick={() => {
            upvote(issue.id);
            toast("Upvoted — thanks for boosting this!");
          }}
        >
          <ThumbsUp className="h-4 w-4" /> Upvote · {issue.upvotes}
        </button>
        <button
          className="btn-ghost"
          onClick={() => {
            confirm(issue.id);
            toast("Confirmed — your verification was added");
          }}
        >
          <CheckCircle2 className="h-4 w-4" /> I see it too · {issue.confirmations}
        </button>
      </div>

      {/* Proof of resolution — Gemini before/after fix verification */}
      {issue.status !== "Resolved" && (
        <div className="card">
          <input ref={proofRef} type="file" accept="image/*" capture="environment" hidden onChange={onProof} />
          <div className="mb-1 flex items-center gap-2">
            <ScanSearch className="h-4 w-4 text-brand-600" />
            <span className="text-sm font-bold text-ink">Mark as fixed</span>
            <span className="chip bg-brand-50 text-brand-700">AI verified</span>
          </div>
          <p className="mb-3 text-[13px] text-muted">
            Upload an "after" photo — the Resolution Agent uses Gemini to confirm the fix before closing.
          </p>
          {verifying ? (
            <div className="flex items-center gap-2 text-sm text-muted">
              <span className="h-2 w-2 animate-pulseDot rounded-full bg-brand-500" />
              Gemini is comparing the proof photo…
            </div>
          ) : verdict ? (
            <div
              className={`rounded-xl p-3 text-sm ${
                verdict.resolved ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold">
                {verdict.resolved ? <CheckCircle2 className="h-4 w-4" /> : null}
                {verdict.resolved ? "Fix verified" : "Not yet resolved"} · {(verdict.confidence * 100).toFixed(0)}% confidence
              </div>
              <div className="mt-0.5">{verdict.note}</div>
              {!verdict.resolved && (
                <button className="btn-ghost mt-2 py-1.5 text-xs" onClick={() => proofRef.current?.click()}>
                  Try another photo
                </button>
              )}
            </div>
          ) : (
            <button className="btn-primary w-full" onClick={() => proofRef.current?.click()}>
              <Camera className="h-4 w-4" /> Upload proof photo
            </button>
          )}
        </div>
      )}

      {/* Escalation — public accountability when the SLA is breached */}
      {issue.status !== "Resolved" && (
        <div className="card">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <Megaphone className="h-4 w-4 text-red-600" />
            <span className="text-sm font-bold text-ink">Escalate</span>
            {sla.tone === "late" && <span className="chip bg-red-50 text-red-700">SLA breached</span>}
            <span className="chip bg-brand-50 text-brand-700">AI accountability</span>
          </div>
          <p className="mb-3 text-[13px] text-muted">
            If the authority misses the SLA, the Escalation Agent drafts a public post tagging them plus your rights &amp; next steps.
          </p>
          {escalating ? (
            <div className="flex items-center gap-2 text-sm text-muted">
              <span className="h-2 w-2 animate-pulseDot rounded-full bg-red-500" />
              Gemini is drafting the escalation…
            </div>
          ) : issue.escalationPost ? (
            <div className="space-y-2">
              <div className="whitespace-pre-wrap rounded-xl bg-gray-50 p-3 text-[13px] leading-snug text-ink ring-1 ring-black/5">
                {issue.escalationPost}
              </div>
              {issue.escalationRights && (
                <div className="rounded-xl bg-amber-50 p-3 text-[12px] leading-snug text-amber-800">
                  <span className="font-bold">Your rights:</span> {issue.escalationRights}
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button
                  className="btn-ghost"
                  onClick={() => {
                    navigator.clipboard?.writeText(issue.escalationPost ?? "");
                    toast("Escalation post copied");
                  }}
                >
                  <Copy className="h-4 w-4" /> Copy post
                </button>
                <a
                  className="btn-ghost"
                  href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(issue.escalationPost)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Share2 className="h-4 w-4" /> Share to X
                </a>
              </div>
            </div>
          ) : (
            <button className="btn-primary w-full" onClick={onEscalate}>
              <Megaphone className="h-4 w-4" /> Draft public escalation
            </button>
          )}
        </div>
      )}

      {/* Agent trail */}
      <div className="card">
        <div className="mb-4 flex items-center gap-2">
          <Bot className="h-4 w-4 text-brand-600" />
          <span className="text-sm font-bold text-ink">Agent activity</span>
          <span className="chip bg-gray-100 text-muted">transparent & grounded</span>
        </div>
        {issue.steps.length ? (
          <AgentTimeline steps={issue.steps} />
        ) : (
          <p className="text-sm text-muted">Agents queued — processing shortly.</p>
        )}
      </div>
    </div>
  );
}
