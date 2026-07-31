import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTimer, formatElapsed } from "../context/TimerContext";

const links = [
  { to: "/", label: "Dashboard" },
  { to: "/clients", label: "Clients" },
  { to: "/projects", label: "Projects" },
  { to: "/tasks", label: "Tasks" },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const { active, elapsedMs, stop } = useTimer();
  const navigate = useNavigate();

  async function handleStop() {
    await stop();
  }

  return (
    <header className="border-b border-ink/10 bg-paper sticky top-0 z-10">
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <span className="font-display text-xl font-semibold tracking-tight">FreelanceFlow</span>
          <nav className="flex gap-5 font-body text-sm">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.to === "/"}
                className={({ isActive }) =>
                  `pb-1 border-b-2 transition-colors ${
                    isActive ? "border-ledger text-ink" : "border-transparent text-slate hover:text-ink"
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-4">
          {active && (
            <div className="flex items-center gap-3 bg-ink text-paper px-3 py-1.5 rounded-md">
              <span className="w-2 h-2 rounded-full bg-ledger animate-pulse" />
              <span className="tabular text-sm">{formatElapsed(elapsedMs)}</span>
              <span className="text-xs text-paper/60 hidden sm:inline">{active.projectName}</span>
              <button onClick={handleStop} className="text-xs font-medium text-gold hover:underline">
                Stop
              </button>
            </div>
          )}
          {user && (
            <div className="flex items-center gap-3 text-sm">
              <span className="stamp text-ledger">{user.tier}</span>
              <button
                onClick={() => {
                  logout();
                  navigate("/login");
                }}
                className="text-slate hover:text-ink"
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
