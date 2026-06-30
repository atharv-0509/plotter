import { useMemo, useState } from "react";
import { useIssues } from "../store";
import { CATEGORY_META, SEVERITY_META } from "../data/mock";
import { slaLabel, timeAgo } from "../lib/format";
import type { IssueStatus } from "../types";

const TABS: (IssueStatus | "All" | "Overdue")[] = ["All", "Dispatched", "In Progress", "Overdue", "Resolved"];
const STATUS_OPTIONS: IssueStatus[] = ["Dispatched", "In Progress", "Resolved"];

export default function Dashboard() {
  const { issues, setStatus } = useIssues();
  const [tab, setTab] = useState<(typeof TABS)[number]>("All");

  const rows = useMemo(() => {
    return issues.filter((i) => {
      if (tab === "All") return true;
      if (tab === "Overdue") return slaLabel(i.slaDueAt, i.status).tone === "late";
      return i.status === tab;
    });
  }, [issues, tab]);

  const open = issues.filter((i) => i.status !== "Resolved").length;
  const overdue = issues.filter((i) => slaLabel(i.slaDueAt, i.status).tone === "late").length;
  const resolved = issues.filter((i) => i.status === "Resolved").length;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold tracking-tight text-ink">Authority console</h1>
        <p className="text-sm text-muted">Ward 151 — Koramangala · BBMP</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Stat label="Open" value={open} tone="brand" />
        <Stat label="Overdue" value={overdue} tone="red" />
        <Stat label="Resolved" value={resolved} tone="green" />
      </div>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`chip flex-none ${tab === t ? "bg-brand-600 text-white" : "bg-white text-muted ring-1 ring-black/5"}`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="stagger space-y-2">
        {rows.map((i) => {
          const cat = CATEGORY_META[i.category];
          const sev = SEVERITY_META[i.severity];
          const sla = slaLabel(i.slaDueAt, i.status);
          return (
            <div key={i.id} className="card p-3">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 flex-none place-items-center rounded-lg text-lg" style={{ background: cat.bg }}>
                  {cat.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold text-ink">{i.title}</div>
                  <div className="flex items-center gap-2 text-[11px] text-muted">
                    <span>{i.id}</span>
                    <span>· {i.department}</span>
                    <span>· {timeAgo(i.reportedAt)}</span>
                  </div>
                </div>
                <div className="flex flex-none flex-col items-end gap-1">
                  <span className="chip" style={{ background: sev.bg, color: sev.color }}>{i.severity}</span>
                  <span className={`chip ${sla.tone === "late" ? "bg-red-50 text-red-700" : sla.tone === "done" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                    {sla.text}
                  </span>
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-black/5 pt-2">
                <span className="text-[11px] font-semibold text-muted">Update status</span>
                <select
                  value={i.status}
                  onChange={(e) => setStatus(i.id, e.target.value as IssueStatus)}
                  className="rounded-lg bg-gray-50 px-2 py-1 text-xs font-semibold text-ink outline-none ring-1 ring-black/5 focus:ring-brand-400"
                >
                  {[i.status, ...STATUS_OPTIONS.filter((s) => s !== i.status)].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          );
        })}
        {rows.length === 0 && <div className="card text-center text-sm text-muted">Nothing here 🎉</div>}
      </div>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone: "brand" | "red" | "green" }) {
  const map = {
    brand: "text-brand-700 bg-brand-50",
    red: "text-red-700 bg-red-50",
    green: "text-emerald-700 bg-emerald-50",
  }[tone];
  return (
    <div className={`rounded-2xl p-4 text-center ${map}`}>
      <div className="text-2xl font-extrabold">{value}</div>
      <div className="text-xs font-semibold">{label}</div>
    </div>
  );
}
