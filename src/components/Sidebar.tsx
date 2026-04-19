import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function LogoIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-6 w-6"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 2 4 7v10l8 5 8-5V7l-8-5Z" />
      <path d="M8 10h8M8 14h8" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

function DashboardIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 13.5V20h6v-6.5H4Zm10 0V20h6v-6.5h-6ZM4 4h6v6.5H4V4Zm10 0h6v10.5h-6V4Z" />
    </svg>
  );
}

function PortfolioIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 7h14v12H5zM9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7" />
    </svg>
  );
}

function WatchlistIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m12 17.3-5.9 3.2 1.3-6.6L2.4 9.1l6.7-.8L12 2.2l2.9 6.1 6.7.8-5 4.8 1.3 6.6z" />
    </svg>
  );
}

function AlertsIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3a6 6 0 0 0-6 6v3.2c0 .8-.3 1.5-.8 2.1L4 16h16l-1.2-1.7c-.5-.6-.8-1.3-.8-2.1V9a6 6 0 0 0-6-6Zm0 18a2.5 2.5 0 0 0 2.4-1.8H9.6A2.5 2.5 0 0 0 12 21Z" />
    </svg>
  );
}

function OverviewIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 19h16M5 15.5l4-4 3 3 6-7" />
    </svg>
  );
}

function TrendingIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m4 16 5-5 4 4 6-8" />
      <path d="M14 7h5v5" />
    </svg>
  );
}

function NewsIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 4h12v16H5zM17 7h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" />
      <path d="M8 8h6M8 12h6M8 16h4" />
    </svg>
  );
}

function CogIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M10.2 4.8h3.6l.7 2.2a8.2 8.2 0 0 1 1.7 1l2.3-.4 1.8 3.1-1.5 1.7a8.1 8.1 0 0 1 0 2l1.5 1.7-1.8 3.1-2.3-.4a8.2 8.2 0 0 1-1.7 1l-.7 2.2h-3.6l-.7-2.2a8.2 8.2 0 0 1-1.7-1l-2.3.4-1.8-3.1 1.5-1.7a8.1 8.1 0 0 1 0-2L3.7 10.7l1.8-3.1 2.3.4a8.2 8.2 0 0 1 1.7-1l.7-2.2Z" />
      <circle cx="12" cy="12" r="2.7" />
    </svg>
  );
}

type SidebarProps = {
  collapsed: boolean;
  onToggle: () => void;
};

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const navClass = ({ isActive }: { isActive: boolean }) =>
    [
      "group relative flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-medium transition-all duration-200",
      "hover:scale-[1.02] hover:bg-slate-800/70 hover:shadow-[0_10px_24px_rgba(15,23,42,0.35)]",
      isActive
        ? "border-l-4 border-cyan-400 bg-gradient-to-r from-slate-800 via-slate-800/95 to-emerald-500/10 text-white shadow-[0_0_0_1px_rgba(34,211,238,0.22),0_10px_24px_rgba(14,165,233,0.16)]"
        : "border-l-4 border-transparent text-slate-300",
    ].join(" ");

  const logoutUser = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const userName = user?.name || "Guest";

  return (
    <aside
      className={[
        "fixed inset-y-0 left-0 z-40 flex h-screen flex-col border-r border-slate-800/80 bg-slate-950/95 shadow-[8px_0_30px_rgba(2,6,23,0.45)] backdrop-blur-xl transition-[width] duration-300 ease-out",
        collapsed ? "w-[70px]" : "w-[240px]",
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-3 border-b border-slate-800/70 px-3 py-4">
        <button
          type="button"
          className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-cyan-500 to-emerald-400 text-white shadow-lg shadow-cyan-500/20 transition-transform duration-200 hover:scale-105"
          title="Crypto Tracker"
          aria-label="Crypto Tracker"
        >
          <LogoIcon />
        </button>

        <button
          type="button"
          onClick={onToggle}
          className="grid h-11 w-11 place-items-center rounded-2xl border border-slate-800 bg-slate-900/80 text-slate-200 transition-all duration-200 hover:scale-105 hover:border-cyan-400/40 hover:bg-slate-800"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <MenuIcon />
        </button>
      </div>

      <nav className="flex flex-1 flex-col gap-5 px-3 py-4">
        <div className="space-y-2">
          <p
            className={
              collapsed
                ? "sr-only"
                : "px-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-500"
            }
          >
            Main
          </p>
          <NavLink to="/" end className={navClass} title="Dashboard">
            <DashboardIcon />
            <span className={collapsed ? "sr-only" : "truncate"}>
              Dashboard
            </span>
          </NavLink>
          <NavLink to="/portfolio" className={navClass} title="Portfolio">
            <PortfolioIcon />
            <span className={collapsed ? "sr-only" : "truncate"}>
              Portfolio
            </span>
          </NavLink>
          <NavLink to="/watchlist" className={navClass} title="Watchlist">
            <WatchlistIcon />
            <span className={collapsed ? "sr-only" : "truncate"}>
              Watchlist
            </span>
          </NavLink>
          <NavLink to="/alerts" className={navClass} title="Alerts">
            <AlertsIcon />
            <span className={collapsed ? "sr-only" : "truncate"}>Alerts</span>
          </NavLink>
        </div>

        <div className="space-y-2">
          <p
            className={
              collapsed
                ? "sr-only"
                : "px-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-500"
            }
          >
            Market
          </p>
          <NavLink to="/overview" className={navClass} title="Overview">
            <OverviewIcon />
            <span className={collapsed ? "sr-only" : "truncate"}>Overview</span>
          </NavLink>
          <NavLink to="/trending" className={navClass} title="Trending">
            <TrendingIcon />
            <span className={collapsed ? "sr-only" : "truncate"}>Trending</span>
          </NavLink>
          <NavLink to="/news" className={navClass} title="News">
            <NewsIcon />
            <span className={collapsed ? "sr-only" : "truncate"}>News</span>
          </NavLink>
        </div>
      </nav>

      <div className="mt-auto space-y-3 border-t border-slate-800/70 p-3">
        <button
          type="button"
          className="flex w-full items-center gap-3 rounded-2xl border border-cyan-400/25 bg-gradient-to-r from-cyan-500 to-emerald-400 px-3 py-3 text-sm font-semibold text-white shadow-[0_12px_24px_rgba(14,165,233,0.25)] transition-all duration-200 hover:scale-[1.02] hover:shadow-[0_16px_28px_rgba(14,165,233,0.3)]"
          title="Settings"
        >
          <CogIcon />
          <span className={collapsed ? "sr-only" : "truncate"}>Settings</span>
        </button>

        <div className="flex items-center gap-3 rounded-2xl border border-slate-800/80 bg-slate-900/70 px-3 py-3">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-cyan-500 to-emerald-400 text-sm font-bold text-white shadow-lg shadow-cyan-500/20">
            {userName.slice(0, 1).toUpperCase()}
          </div>
          <div className={collapsed ? "sr-only" : "min-w-0 flex-1"}>
            <p className="truncate text-sm font-semibold text-white">
              {userName}
            </p>
            <p className="truncate text-xs text-slate-400">Crypto Builder</p>
          </div>
        </div>

        <button
          type="button"
          onClick={logoutUser}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-800 bg-slate-900/80 px-3 py-3 text-sm font-semibold text-slate-200 transition-all duration-200 hover:scale-[1.02] hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-100"
          title="Logout"
        >
          <span className={collapsed ? "sr-only" : "truncate"}>Logout</span>
        </button>
      </div>
    </aside>
  );
}
