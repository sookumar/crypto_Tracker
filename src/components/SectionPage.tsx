import type { ReactNode } from "react";
import { useOutletContext } from "react-router-dom";
import type { LayoutOutletContext } from "./Layout";

type SectionPageProps = {
  title: string;
  description: string;
  children?: ReactNode;
};

export function SectionPage({
  title,
  description,
  children,
}: SectionPageProps) {
  const { theme } = useOutletContext<LayoutOutletContext>();
  const isLight = theme === "light";

  return (
    <div className="space-y-6">
      <header
        className={[
          "rounded-3xl p-6 shadow-[0_20px_60px_rgba(2,6,23,0.12)] backdrop-blur",
          isLight
            ? "border border-slate-200 bg-white/90"
            : "border border-slate-800/70 bg-slate-950/70",
        ].join(" ")}
      >
        <p
          className={[
            "mb-2 text-xs font-semibold uppercase tracking-[0.24em]",
            isLight ? "text-cyan-700/80" : "text-cyan-300/80",
          ].join(" ")}
        >
          Crypto Tracker
        </p>
        <h1
          className={[
            "text-3xl font-semibold tracking-tight md:text-4xl",
            isLight ? "text-slate-900" : "text-white",
          ].join(" ")}
        >
          {title}
        </h1>
        <p
          className={[
            "mt-3 max-w-2xl text-sm leading-6",
            isLight ? "text-slate-600" : "text-slate-400",
          ].join(" ")}
        >
          {description}
        </p>
      </header>
      {children}
    </div>
  );
}
