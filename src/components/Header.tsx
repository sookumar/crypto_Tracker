import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

type ThemeMode = "dark" | "light";

type NotificationItem = {
  id: string;
  title: string;
  detail: string;
  tone: "info" | "success" | "warning";
};

type HeaderProps = {
  title: string;
  searchTerm: string;
  onSearchTermChange: (value: string) => void;
  theme: ThemeMode;
  onThemeToggle: () => void;
  unreadCount?: number;
};

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3a6 6 0 0 0-6 6v3.2c0 .8-.3 1.5-.8 2.1L4 16h16l-1.2-1.7c-.5-.6-.8-1.3-.8-2.1V9a6 6 0 0 0-6-6Z" />
      <path d="M9.6 18a2.5 2.5 0 0 0 4.8 0" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5.5 20a6.5 6.5 0 0 1 13 0" />
    </svg>
  );
}

function SettingsIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10.2 4.8h3.6l.7 2.2a8.2 8.2 0 0 1 1.7 1l2.3-.4 1.8 3.1-1.5 1.7a8.1 8.1 0 0 1 0 2l1.5 1.7-1.8 3.1-2.3-.4a8.2 8.2 0 0 1-1.7 1l-.7 2.2h-3.6l-.7-2.2a8.2 8.2 0 0 1-1.7-1l-2.3.4-1.8-3.1 1.5-1.7a8.1 8.1 0 0 1 0-2L3.7 10.7l1.8-3.1 2.3.4a8.2 8.2 0 0 1 1.7-1l.7-2.2Z" />
      <circle cx="12" cy="12" r="2.7" />
    </svg>
  );
}

export function Header({
  title,
  searchTerm,
  onSearchTermChange,
  theme,
  onThemeToggle,
  unreadCount = 3,
}: HeaderProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [readNotificationIds, setReadNotificationIds] = useState<Set<string>>(
    new Set(),
  );
  const panelRef = useRef<HTMLDivElement | null>(null);

  const notifications: NotificationItem[] = useMemo(
    () => [
      {
        id: "n1",
        title: "BTC alert fired",
        detail: "Bitcoin crossed your price target.",
        tone: "success",
      },
      {
        id: "n2",
        title: "Market news update",
        detail: "Ethereum ETF flow update is now available.",
        tone: "info",
      },
      {
        id: "n3",
        title: "Watchlist review",
        detail: "3 coins moved more than 5% today.",
        tone: "warning",
      },
    ],
    [],
  );

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        panelRef.current &&
        !panelRef.current.contains(event.target as Node)
      ) {
        setNotificationsOpen(false);
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    setNotificationsOpen(false);
    setMenuOpen(false);
    setMobileSearchOpen(false);
  }, [title]);

  const userName = user?.name?.trim() || "Guest";
  const userInitial = userName.slice(0, 1).toUpperCase();

  const isLight = theme === "light";

  const unreadNotificationCount = useMemo(() => {
    // Keep backward compatibility with the incoming unreadCount prop by
    // treating extra count as external unread items.
    const localUnread = notifications.filter(
      (item) => !readNotificationIds.has(item.id),
    ).length;
    const externalUnread = Math.max(unreadCount - notifications.length, 0);
    return localUnread + externalUnread;
  }, [notifications, readNotificationIds, unreadCount]);

  useEffect(() => {
    if (!notificationsOpen) {
      return;
    }

    // Opening the panel is treated as reading current notifications.
    setReadNotificationIds(new Set(notifications.map((item) => item.id)));
  }, [notifications, notificationsOpen]);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header
      ref={panelRef}
      className={[
        "sticky top-4 z-30 mb-5 rounded-[28px] px-4 py-4 backdrop-blur-xl transition-colors duration-300 md:px-5",
        isLight
          ? "border border-slate-200 bg-white/85 text-slate-900 shadow-[0_20px_45px_rgba(15,23,42,0.08)]"
          : "border border-white/10 bg-slate-950/70 text-slate-100 shadow-[0_24px_60px_rgba(2,6,23,0.35)]",
      ].join(" ")}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <p
            className={[
              "text-[11px] font-semibold uppercase tracking-[0.26em]",
              isLight ? "text-cyan-700/90" : "text-cyan-300/80",
            ].join(" ")}
          >
            Crypto Tracker
          </p>
          <h1 className="mt-1 truncate text-2xl font-semibold tracking-tight md:text-3xl">
            {title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3">
          <div className="relative hidden sm:block">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
              <SearchIcon />
            </span>
            <input
              value={searchTerm}
              onChange={(event) => onSearchTermChange(event.target.value)}
              placeholder="Search crypto..."
              className={[
                "w-[280px] rounded-2xl border px-10 py-2.5 text-sm outline-none transition",
                isLight
                  ? "border-slate-200 bg-white/90 text-slate-900 placeholder:text-slate-400 focus:border-cyan-400"
                  : "border-white/10 bg-slate-900/80 text-slate-100 placeholder:text-slate-400 focus:border-cyan-400/50",
              ].join(" ")}
            />
          </div>

          <button
            type="button"
            onClick={() => setMobileSearchOpen((value) => !value)}
            className={[
              "grid h-11 w-11 place-items-center rounded-2xl border transition sm:hidden",
              isLight
                ? "border-slate-200 bg-white/90 text-slate-800"
                : "border-white/10 bg-slate-900/80 text-slate-100",
            ].join(" ")}
            aria-label="Search crypto"
            title="Search crypto"
          >
            <SearchIcon />
          </button>

          <button
            type="button"
            onClick={() => setNotificationsOpen((value) => !value)}
            className={[
              "relative grid h-11 w-11 place-items-center rounded-2xl border transition hover:scale-[1.03]",
              isLight
                ? "border-slate-200 bg-white/90 text-slate-800"
                : "border-white/10 bg-slate-900/80 text-slate-100",
            ].join(" ")}
            aria-label="Notifications"
            title="Notifications"
          >
            <BellIcon />
            {unreadNotificationCount > 0 && (
              <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-lg shadow-rose-500/30">
                {unreadNotificationCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onThemeToggle}
            className={[
              "group flex h-11 items-center gap-2 rounded-2xl border px-3 text-sm font-medium transition hover:scale-[1.02]",
              isLight
                ? "border-slate-200 bg-white/90 text-slate-800"
                : "border-white/10 bg-slate-900/80 text-slate-100",
            ].join(" ")}
            aria-label="Toggle theme"
            title="Toggle theme"
          >
            <span
              className={[
                "flex h-6 w-6 items-center justify-center rounded-full transition-transform duration-300",
                theme === "light"
                  ? "translate-x-0 bg-amber-100 text-amber-500"
                  : "translate-x-0 bg-slate-800 text-cyan-300",
              ].join(" ")}
            >
              {theme === "light" ? <SunIcon /> : <MoonIcon />}
            </span>
            <span className="hidden lg:inline">
              {theme === "light" ? "Light" : "Dark"}
            </span>
          </button>

          {user ? (
            <button
              type="button"
              onClick={() => setMenuOpen((value) => !value)}
              className={[
                "flex items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition hover:scale-[1.01]",
                isLight
                  ? "border-slate-200 bg-white/90 text-slate-900"
                  : "border-white/10 bg-slate-900/80 text-slate-100",
              ].join(" ")}
              aria-label="User menu"
              title="User menu"
            >
              <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-cyan-500 to-emerald-400 text-sm font-bold text-white shadow-lg shadow-cyan-500/20">
                {userInitial}
              </span>
              <span className="hidden min-w-0 sm:block">
                <span className="block truncate text-sm font-semibold">
                  {user.name}
                </span>
                <span
                  className={[
                    "block truncate text-xs",
                    isLight ? "text-slate-500" : "text-slate-400",
                  ].join(" ")}
                >
                  {user.email}
                </span>
              </span>
            </button>
          ) : (
            <Link
              to="/login"
              className="rounded-2xl bg-gradient-to-r from-cyan-500 to-emerald-400 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_18px_30px_rgba(14,165,233,0.18)] transition hover:scale-[1.01]"
            >
              Login
            </Link>
          )}
        </div>
      </div>

      {mobileSearchOpen && (
        <div className="mt-4 sm:hidden">
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
              <SearchIcon />
            </span>
            <input
              value={searchTerm}
              onChange={(event) => onSearchTermChange(event.target.value)}
              placeholder="Search crypto..."
              className={[
                "w-full rounded-2xl py-2.5 pl-10 pr-4 text-sm outline-none",
                isLight
                  ? "border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:border-cyan-400"
                  : "border border-white/10 bg-slate-900/80 text-slate-100 placeholder:text-slate-400 focus:border-cyan-400/50",
              ].join(" ")}
            />
          </div>
        </div>
      )}

      {notificationsOpen && (
        <div
          className={[
            "absolute right-4 top-[calc(100%+0.5rem)] w-[340px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-3xl animate-[fadeScale_180ms_ease-out]",
            isLight
              ? "border border-slate-200 bg-white shadow-[0_18px_42px_rgba(15,23,42,0.14)]"
              : "border border-white/10 bg-slate-950/95 shadow-[0_30px_60px_rgba(2,6,23,0.45)]",
          ].join(" ")}
        >
          <div
            className={[
              "flex items-center justify-between px-4 py-3",
              isLight ? "border-b border-slate-200" : "border-b border-white/5",
            ].join(" ")}
          >
            <p
              className={
                isLight
                  ? "text-sm font-semibold text-slate-900"
                  : "text-sm font-semibold text-white"
              }
            >
              Notifications
            </p>
            <p
              className={
                isLight ? "text-xs text-slate-500" : "text-xs text-slate-400"
              }
            >
              {unreadNotificationCount} unread
            </p>
          </div>
          <div className="space-y-2 p-3">
            {notifications.map((item) => (
              <div
                key={item.id}
                className={[
                  "rounded-2xl p-3 transition",
                  isLight
                    ? "border border-slate-200 bg-slate-50 hover:bg-slate-100"
                    : "border border-white/5 bg-white/5 hover:bg-white/8",
                ].join(" ")}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={[
                      "mt-0.5 h-2.5 w-2.5 rounded-full",
                      item.tone === "success"
                        ? "bg-emerald-400"
                        : item.tone === "warning"
                          ? "bg-amber-400"
                          : "bg-cyan-400",
                    ].join(" ")}
                  />
                  <div className="min-w-0">
                    <p
                      className={
                        isLight
                          ? "text-sm font-semibold text-slate-900"
                          : "text-sm font-semibold text-white"
                      }
                    >
                      {item.title}
                    </p>
                    <p
                      className={
                        isLight
                          ? "mt-1 text-sm text-slate-600"
                          : "mt-1 text-sm text-slate-400"
                      }
                    >
                      {item.detail}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {menuOpen && user && (
        <div
          className={[
            "absolute right-4 top-[calc(100%+0.5rem)] w-56 overflow-hidden rounded-3xl animate-[fadeScale_180ms_ease-out]",
            isLight
              ? "border border-slate-200 bg-white shadow-[0_18px_42px_rgba(15,23,42,0.14)]"
              : "border border-white/10 bg-slate-950/95 shadow-[0_30px_60px_rgba(2,6,23,0.45)]",
          ].join(" ")}
        >
          <div
            className={[
              "px-4 py-3",
              isLight ? "border-b border-slate-200" : "border-b border-white/5",
            ].join(" ")}
          >
            <p
              className={
                isLight
                  ? "text-sm font-semibold text-slate-900"
                  : "text-sm font-semibold text-white"
              }
            >
              {user.name}
            </p>
            <p
              className={
                isLight ? "text-xs text-slate-500" : "text-xs text-slate-400"
              }
            >
              {user.email}
            </p>
          </div>
          <div className="p-2">
            <button
              type="button"
              className={[
                "flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition",
                isLight
                  ? "text-slate-700 hover:bg-slate-100"
                  : "text-slate-200 hover:bg-white/5",
              ].join(" ")}
            >
              <UserIcon />
              Profile
            </button>
            <button
              type="button"
              className={[
                "flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition",
                isLight
                  ? "text-slate-700 hover:bg-slate-100"
                  : "text-slate-200 hover:bg-white/5",
              ].join(" ")}
            >
              <SettingsIcon />
              Settings
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className={[
                "flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition",
                isLight
                  ? "text-rose-600 hover:bg-rose-50"
                  : "text-rose-200 hover:bg-rose-500/10",
              ].join(" ")}
            >
              <span
                className={[
                  "h-4 w-4 rounded-full",
                  isLight
                    ? "border border-rose-300"
                    : "border border-rose-300/40",
                ].join(" ")}
              />
              Logout
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
