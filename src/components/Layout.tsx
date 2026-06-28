import { NavLink, Outlet } from "react-router-dom";
import { Award, BarChart3, Landmark, type LucideIcon, MapPin, Megaphone, PlusCircle } from "lucide-react";
import { useAuth } from "../lib/auth";
import { useIssues } from "../store";
import { statsFor } from "../lib/civic";

const NAV: { to: string; label: string; icon: LucideIcon; end?: boolean }[] = [
  { to: "/", label: "Report", icon: PlusCircle, end: true },
  { to: "/explore", label: "Map", icon: MapPin },
  { to: "/track", label: "Track", icon: Megaphone },
  { to: "/dashboard", label: "Authority", icon: Landmark },
  { to: "/impact", label: "Impact", icon: BarChart3 },
];

export default function Layout() {
  const { user, signIn, logout, reporterName } = useAuth();
  const { issues } = useIssues();
  const { stats } = statsFor(issues, reporterName);
  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col bg-[#f6f7fb] sm:max-w-lg">
      {/* Top bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-black/5 bg-white/90 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-2">
          <img src="/logo.png" alt="CivicPulse" className="h-9 w-9 rounded-xl object-cover shadow-card" />
          <div className="leading-tight">
            <div className="text-base font-extrabold tracking-tight text-ink">
              Civic<span className="text-brand-600">Pulse</span>
            </div>
            <div className="text-[11px] font-medium text-muted">Agentic civic resolver</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5">
            <Award className="h-4 w-4 text-brand-700" />
            <span className="text-sm font-bold text-brand-700">{stats.points}</span>
          </div>
          {user ? (
            <button
              onClick={logout}
              title={`${user.displayName ?? "Signed in"} — tap to sign out`}
              className="grid h-9 w-9 place-items-center overflow-hidden rounded-full bg-brand-600 text-sm font-bold text-white ring-1 ring-black/5"
            >
              {user.photoURL ? (
                <img src={user.photoURL} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                (user.displayName ?? "U").charAt(0)
              )}
            </button>
          ) : (
            <button onClick={signIn} className="btn-primary px-3 py-1.5 text-xs">
              Sign in
            </button>
          )}
        </div>
      </header>

      {/* Page */}
      <main className="flex-1 px-4 pb-28 pt-4">
        <Outlet />
      </main>

      {/* Bottom nav */}
      <nav className="fixed bottom-0 left-1/2 z-20 w-full max-w-md -translate-x-1/2 border-t border-black/5 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:max-w-lg">
        <ul className="flex items-stretch justify-between">
          {NAV.map((n) => (
            <li key={n.to} className="flex-1">
              <NavLink
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold transition ${
                    isActive ? "text-brand-600" : "text-muted hover:text-ink"
                  }`
                }
              >
                <n.icon className="h-5 w-5" />
                {n.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
