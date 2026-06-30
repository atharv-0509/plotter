import { useEffect, useMemo, useState } from "react";
import { Award, CheckCircle2, Crown, Eye, Flag, Flame, Layers, Radar, Star, Trophy } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useIssues } from "../store";
import { useAuth } from "../lib/auth";
import { generateHotspots, type Hotspot } from "../lib/gemini";
import { badgeFor, statsFor } from "../lib/civic";
import { CATEGORY_META, CURRENT_CITIZEN, HOTSPOTS, SEVERITY_META } from "../data/mock";
import type { Category } from "../types";

// Session cache so the Insights Agent only spends a Gemini call when data changes.
let hotspotCache: Hotspot[] | null = null;
let hotspotCacheLen = -1;

export default function Impact() {
  const { issues } = useIssues();
  const { user } = useAuth();
  const displayName = user?.displayName ?? CURRENT_CITIZEN.name;

  const byCat = useMemo(() => {
    const m = new Map<Category, number>();
    issues.forEach((i) => m.set(i.category, (m.get(i.category) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [issues]);
  const max = Math.max(1, ...byCat.map(([, n]) => n));

  const resolved = issues.filter((i) => i.status === "Resolved").length;
  const rate = Math.round((resolved / Math.max(1, issues.length)) * 100);

  // Real gamification computed from live data.
  const { stats, rank } = useMemo(() => statsFor(issues, displayName), [issues, displayName]);

  // Insights Agent — Gemini predicts hotspots from the live issues (falls back to seed list).
  const [hotspots, setHotspots] = useState<Hotspot[]>(hotspotCache ?? HOTSPOTS);
  const [forecasting, setForecasting] = useState(false);
  useEffect(() => {
    // Only re-forecast (spend a Gemini call) when the issue count actually changes.
    if (hotspotCache && hotspotCacheLen === issues.length) {
      setHotspots(hotspotCache);
      return;
    }
    let cancelled = false;
    setForecasting(true);
    generateHotspots(issues.map((i) => ({ category: i.category, address: i.address, severity: i.severity })))
      .then((hs) => {
        if (hs && hs.length) {
          hotspotCache = hs;
          hotspotCacheLen = issues.length;
          if (!cancelled) setHotspots(hs);
        }
      })
      .finally(() => !cancelled && setForecasting(false));
    return () => {
      cancelled = true;
    };
  }, [issues.length]);

  // Achievements — unlocked from real activity.
  const achievements = useMemo(() => {
    const mine = issues.filter((i) => i.reportedBy === displayName);
    const cats = new Set(mine.map((i) => i.category)).size;
    const list: { label: string; icon: LucideIcon; bg: string; fg: string; earned: boolean }[] = [
      { label: "First Report", icon: Flag, bg: "bg-emerald-50", fg: "text-emerald-600", earned: stats.reports >= 1 },
      { label: "On a Roll", icon: Flame, bg: "bg-orange-50", fg: "text-orange-600", earned: stats.reports >= 5 },
      { label: "Resolver", icon: CheckCircle2, bg: "bg-sky-50", fg: "text-sky-600", earned: stats.resolved >= 1 },
      { label: "Top 3 Ward", icon: Trophy, bg: "bg-amber-50", fg: "text-amber-600", earned: rank <= 3 },
      { label: "Community Eye", icon: Eye, bg: "bg-purple-50", fg: "text-purple-600", earned: stats.upvotes >= 10 },
      { label: "Multi-Domain", icon: Layers, bg: "bg-indigo-50", fg: "text-indigo-600", earned: cats >= 3 },
      { label: "Civic Star", icon: Star, bg: "bg-teal-50", fg: "text-teal-600", earned: stats.points >= 500 },
      { label: "Champion", icon: Crown, bg: "bg-pink-50", fg: "text-pink-600", earned: stats.points >= 1000 },
    ];
    return list;
  }, [issues, displayName, stats, rank]);
  const earnedCount = achievements.filter((a) => a.earned).length;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold tracking-tight text-ink">Impact & insights</h1>
        <p className="text-sm text-muted">Powered by the Insights Agent</p>
      </div>

      {/* headline stats */}
      <div className="grid grid-cols-2 gap-3">
        <div className="card text-center">
          <div className="text-3xl font-extrabold text-brand-700">{issues.length}</div>
          <div className="text-xs font-semibold text-muted">Total reports</div>
        </div>
        <div className="card text-center">
          <div className="text-3xl font-extrabold text-emerald-600">{rate}%</div>
          <div className="text-xs font-semibold text-muted">Resolution rate</div>
        </div>
      </div>

      {/* category breakdown */}
      <div className="card">
        <div className="mb-3 text-sm font-bold text-ink">Issues by category</div>
        <div className="space-y-2.5">
          {byCat.map(([cat, n]) => (
            <div key={cat} className="flex items-center gap-3">
              <div className="w-7 text-center">{CATEGORY_META[cat].icon}</div>
              <div className="flex-1">
                <div className="mb-1 flex justify-between text-xs font-semibold text-muted">
                  <span>{cat}</span>
                  <span>{n}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${(n / max) * 100}%`, background: CATEGORY_META[cat].color }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* predictive hotspots */}
      <div className="card">
        <div className="mb-3 flex items-center gap-2">
          <Radar className={`h-4 w-4 text-brand-600 ${forecasting ? "animate-spin" : ""}`} />
          <span className="text-sm font-bold text-ink">Predicted hotspots</span>
          <span className="chip bg-amber-50 text-amber-700">
            {forecasting ? "Gemini forecasting…" : "AI forecast"}
          </span>
        </div>
        <div className="space-y-2">
          {hotspots.map((h) => {
            const sev = h.risk === "High" ? SEVERITY_META.High : SEVERITY_META.Medium;
            const meta = CATEGORY_META[h.category] ?? CATEGORY_META.Other;
            return (
              <div key={h.area} className="flex items-start gap-3 rounded-xl bg-gray-50 p-3">
                <span className="text-lg">{meta.icon}</span>
                <div className="flex-1">
                  <div className="text-sm font-semibold text-ink">{h.area}</div>
                  <div className="text-[12px] text-muted">{h.reason}</div>
                </div>
                <span className="chip" style={{ background: sev.bg, color: sev.color }}>{h.risk}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* gamification */}
      <div className="card bg-gradient-to-br from-brand-600 to-brand-800 text-white ring-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {user?.photoURL && (
              <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="h-11 w-11 rounded-full ring-2 ring-white/40" />
            )}
            <div>
              <div className="text-xs font-semibold opacity-80">{displayName}</div>
              <div className="flex items-center gap-1.5 text-lg font-extrabold">
                <Award className="h-5 w-5" /> {badgeFor(stats.points)}
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-3xl font-extrabold">{stats.points}</div>
            <div className="text-xs opacity-80">points</div>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-white/15 py-2">
            <div className="text-lg font-bold">{stats.reports}</div>
            <div className="text-[11px] opacity-80">reports</div>
          </div>
          <div className="rounded-xl bg-white/15 py-2">
            <div className="text-lg font-bold">{stats.resolved}</div>
            <div className="text-[11px] opacity-80">resolved</div>
          </div>
          <div className="rounded-xl bg-white/15 py-2">
            <div className="text-lg font-bold">#{rank}</div>
            <div className="text-[11px] opacity-80">in ward</div>
          </div>
        </div>
      </div>

      {/* achievements */}
      <div className="card">
        <div className="mb-4 flex items-center justify-between">
          <span className="text-sm font-bold text-ink">🏅 Achievements</span>
          <span className="chip bg-brand-50 text-brand-700">{earnedCount}/{achievements.length} unlocked</span>
        </div>
        <div className="grid grid-cols-4 gap-y-4">
          {achievements.map((a) => (
            <div key={a.label} className="flex flex-col items-center gap-1.5">
              <div
                className={`grid h-14 w-14 place-items-center rounded-2xl transition ${
                  a.earned ? a.bg : "bg-gray-100"
                } ${a.earned ? "" : "opacity-60"}`}
              >
                <a.icon className={`h-6 w-6 ${a.earned ? a.fg : "text-gray-300"}`} strokeWidth={2.2} />
              </div>
              <span
                className={`px-0.5 text-center text-[10px] font-semibold leading-tight ${
                  a.earned ? "text-ink" : "text-gray-400"
                }`}
              >
                {a.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
