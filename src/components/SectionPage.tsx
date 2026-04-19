import type { ReactNode } from "react";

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
  return (
    <div className="space-y-6">
      <header className="rounded-3xl border border-slate-800/70 bg-slate-950/70 p-6 shadow-[0_20px_60px_rgba(2,6,23,0.35)] backdrop-blur">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.24em] text-cyan-300/80">
          Crypto Tracker
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-white md:text-4xl">
          {title}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">
          {description}
        </p>
      </header>
      {children}
    </div>
  );
}
