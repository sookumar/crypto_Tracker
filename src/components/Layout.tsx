import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";

export type LayoutOutletContext = {
  searchTerm: string;
  theme: "dark" | "light";
};

export function Layout() {
  const { user } = useAuth();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    if (typeof window === "undefined") {
      return "dark";
    }

    const stored = window.localStorage.getItem("crypto-tracker-theme");
    return stored === "light" ? "light" : "dark";
  });

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.classList.toggle("light", theme === "light");
    root.classList.toggle("dark", theme === "dark");
    window.localStorage.setItem("crypto-tracker-theme", theme);
  }, [theme]);

  const routeTitle = (() => {
    if (location.pathname === "/") {
      return `Welcome back, ${user?.name ?? "Guest"}`;
    }

    const titles: Record<string, string> = {
      "/portfolio": "Portfolio",
      "/watchlist": "Watchlist",
      "/alerts": "Alerts",
      "/overview": "Market Overview",
      "/trending": "Trending Coins",
      "/news": "News",
    };

    return titles[location.pathname] ?? "Crypto Tracker";
  })();

  const headerThemeClasses =
    theme === "light"
      ? "bg-[radial-gradient(circle_at_top_left,rgba(14,165,233,0.12),transparent_32%),radial-gradient(circle_at_top_right,rgba(16,185,129,0.10),transparent_30%),linear-gradient(180deg,#f8fbff_0%,#eef5fb_48%,#e9f1f8_100%)] text-slate-900"
      : "bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.14),transparent_30%),radial-gradient(circle_at_top_right,rgba(20,184,166,0.10),transparent_28%),linear-gradient(180deg,#07111f_0%,#091423_48%,#060c16_100%)] text-slate-100";

  return (
    <div
      style={{
        ["--sidebar-width" as string]: collapsed ? "70px" : "240px",
      }}
      className={[
        "min-h-screen transition-colors duration-300",
        headerThemeClasses,
      ].join(" ")}
    >
      <Sidebar
        collapsed={collapsed}
        onToggle={() => setCollapsed((value) => !value)}
      />
      <main className="min-h-screen px-4 py-4 transition-[margin-left] duration-300 md:px-6 lg:ml-[var(--sidebar-width)] lg:pr-6 lg:py-6">
        <div className="mx-auto w-full max-w-[1600px]">
          <Header
            title={routeTitle}
            searchTerm={searchTerm}
            onSearchTermChange={setSearchTerm}
            theme={theme}
            onThemeToggle={() =>
              setTheme((value) => (value === "dark" ? "light" : "dark"))
            }
            unreadCount={3}
          />
          <Outlet context={{ searchTerm, theme } as LayoutOutletContext} />
        </div>
      </main>
    </div>
  );
}
