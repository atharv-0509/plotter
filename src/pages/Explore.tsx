import { useMemo, useState } from "react";
import { useIssues } from "../store";
import MapView from "../components/MapView";
import IssueDetail from "../components/IssueDetail";
import { CATEGORY_META } from "../data/mock";
import type { Category } from "../types";

const FILTERS: (Category | "All")[] = [
  "All",
  "Pothole",
  "Water Leakage",
  "Streetlight",
  "Waste Management",
  "Drainage",
];

export default function Explore() {
  const { issues } = useIssues();
  const [filter, setFilter] = useState<Category | "All">("All");
  const [selected, setSelected] = useState<string | undefined>(issues[0]?.id);

  const filtered = useMemo(
    () => (filter === "All" ? issues : issues.filter((i) => i.category === filter)),
    [issues, filter]
  );
  const sel = issues.find((i) => i.id === selected);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold tracking-tight text-ink">Community map</h1>
        <p className="text-sm text-muted">{filtered.length} live issues near you</p>
      </div>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`chip flex-none ${
              filter === f ? "bg-brand-600 text-white" : "bg-white text-muted ring-1 ring-black/5"
            }`}
          >
            {f !== "All" && CATEGORY_META[f as Category].icon} {f}
          </button>
        ))}
      </div>

      <MapView issues={filtered} selectedId={selected} onSelect={setSelected} height={300} />

      {sel && (
        <div className="animate-slideUp">
          <IssueDetail issue={sel} />
        </div>
      )}
    </div>
  );
}
