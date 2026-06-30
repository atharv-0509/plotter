import {
  BrainCircuit,
  ExternalLink,
  type LucideIcon,
  Megaphone,
  MessagesSquare,
  Radio,
  Search,
  Send,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import type { AgentStep } from "../types";
import { timeAgo } from "../lib/format";

const AGENT_ICON: Record<AgentStep["agent"], LucideIcon> = {
  "Intake Agent": MessagesSquare,
  "Triage Agent": BrainCircuit,
  "Verification Agent": ShieldCheck,
  "Dispatch Agent": Send,
  "Tracking Agent": Radio,
  "Resolution Agent": Search,
  "Insights Agent": TrendingUp,
  "Escalation Agent": Megaphone,
};

const TOOL_STYLE: Record<NonNullable<AgentStep["tool"]>, string> = {
  Gemini: "bg-brand-50 text-brand-700",
  "Google Maps": "bg-emerald-50 text-emerald-700",
  "Google Search": "bg-amber-50 text-amber-700",
  Firestore: "bg-orange-50 text-orange-700",
  FCM: "bg-purple-50 text-purple-700",
};

export default function AgentTimeline({ steps }: { steps: AgentStep[] }) {
  return (
    <ol className="relative ml-3 space-y-4 border-l-2 border-dashed border-brand-100 pl-5">
      {steps.map((s, idx) => {
        const Icon = AGENT_ICON[s.agent];
        return (
          <li key={idx} className="relative animate-slideUp">
            <span className="absolute -left-[31px] grid h-7 w-7 place-items-center rounded-full bg-white text-brand-600 shadow-card ring-1 ring-black/5">
              <Icon className="h-4 w-4" />
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-ink">{s.agent}</span>
              {s.tool && <span className={`chip ${TOOL_STYLE[s.tool]}`}>{s.tool}</span>}
              <span className="ml-auto text-[11px] text-muted">{timeAgo(s.at)}</span>
            </div>
            <div className="text-sm font-semibold text-ink/90">{s.action}</div>
            <p className="text-[13px] leading-snug text-muted">{s.detail}</p>
            {s.sources && s.sources.length > 0 && (
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-muted">Sources:</span>
                {s.sources.map((src, i) => (
                  <a
                    key={i}
                    href={src.uri}
                    target="_blank"
                    rel="noreferrer"
                    className="chip bg-amber-50 text-amber-700 hover:bg-amber-100"
                    title={src.title}
                  >
                    <ExternalLink className="h-3 w-3" />
                    {src.title.length > 20 ? src.title.slice(0, 20) + "…" : src.title}
                  </a>
                ))}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
