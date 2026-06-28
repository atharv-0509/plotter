import { CheckCircle2, MapPin, ThumbsUp } from "lucide-react";
import type { Issue } from "../types";
import { CATEGORY_META, SEVERITY_META } from "../data/mock";
import { slaLabel, timeAgo } from "../lib/format";

const SLA_TONE: Record<string, string> = {
  ok: "bg-emerald-50 text-emerald-700",
  warn: "bg-amber-50 text-amber-700",
  late: "bg-red-50 text-red-700",
  done: "bg-gray-100 text-gray-600",
};

export default function IssueCard({
  issue,
  onClick,
}: {
  issue: Issue;
  onClick?: () => void;
}) {
  const cat = CATEGORY_META[issue.category];
  const sev = SEVERITY_META[issue.severity];
  const sla = slaLabel(issue.slaDueAt, issue.status);

  return (
    <button onClick={onClick} className="card w-full text-left transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="flex gap-3">
        {issue.imageUrl ? (
          <img
            src={issue.imageUrl}
            alt=""
            className="h-16 w-16 flex-none rounded-xl object-cover ring-1 ring-black/5"
            loading="lazy"
          />
        ) : (
          <div
            className="grid h-16 w-16 flex-none place-items-center rounded-xl text-2xl"
            style={{ background: cat.bg }}
          >
            {cat.icon}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="chip" style={{ background: cat.bg, color: cat.color }}>
              {cat.icon} {issue.category}
            </span>
            <span className="chip" style={{ background: sev.bg, color: sev.color }}>
              {issue.severity}
            </span>
          </div>
          <h3 className="mt-1 line-clamp-2 text-sm font-bold text-ink">{issue.title}</h3>
          <div className="mt-1 flex items-center gap-1 text-[11px] text-muted">
            <MapPin className="h-3 w-3 flex-none" />
            <span className="truncate">{issue.address}</span>
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-3 text-[12px] font-semibold text-muted">
          <span className="flex items-center gap-1">
            <ThumbsUp className="h-3.5 w-3.5" /> {issue.upvotes}
          </span>
          <span className="flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5" /> {issue.confirmations}
          </span>
          <span>· {timeAgo(issue.reportedAt)}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className={`chip ${SLA_TONE[sla.tone]}`}>{sla.text}</span>
          <span className="chip bg-brand-50 text-brand-700">{issue.status}</span>
        </div>
      </div>
    </button>
  );
}
