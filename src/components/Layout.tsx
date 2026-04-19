import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";

export function Layout() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div
      style={{
        ["--sidebar-width" as string]: collapsed ? "70px" : "240px",
      }}
      className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.14),transparent_30%),radial-gradient(circle_at_top_right,rgba(20,184,166,0.10),transparent_28%),linear-gradient(180deg,#07111f_0%,#091423_48%,#060c16_100%)] text-slate-100"
    >
      <Sidebar
        collapsed={collapsed}
        onToggle={() => setCollapsed((value) => !value)}
      />
      <main className="min-h-screen px-4 py-4 transition-[margin-left] duration-300 md:px-6 lg:ml-[var(--sidebar-width)] lg:pr-6 lg:py-6">
        <div className="mx-auto w-full max-w-[1600px]">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
