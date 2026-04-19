import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  if (user) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    login(name, email);
    navigate("/", { replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.16),transparent_28%),linear-gradient(180deg,#07111f_0%,#060c16_100%)] px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-[28px] border border-slate-800/80 bg-slate-950/80 p-8 shadow-[0_30px_80px_rgba(2,6,23,0.45)] backdrop-blur"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-300/80">
          Crypto Tracker
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white">
          Sign in
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-400">
          Enter your name and email to unlock the dashboard.
        </p>

        <label className="mt-6 block text-sm font-medium text-slate-300">
          Name
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-2 w-full rounded-2xl border border-slate-800 bg-slate-900/90 px-4 py-3 text-white outline-none transition focus:border-cyan-400/60 focus:ring-4 focus:ring-cyan-500/10"
            placeholder="Suraj"
            required
          />
        </label>

        <label className="mt-4 block text-sm font-medium text-slate-300">
          Email
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-2 w-full rounded-2xl border border-slate-800 bg-slate-900/90 px-4 py-3 text-white outline-none transition focus:border-cyan-400/60 focus:ring-4 focus:ring-cyan-500/10"
            placeholder="suraj@crypto.app"
            required
          />
        </label>

        <button
          type="submit"
          className="mt-6 w-full rounded-2xl bg-gradient-to-r from-cyan-500 to-emerald-400 px-4 py-3 text-sm font-semibold text-white shadow-[0_18px_30px_rgba(14,165,233,0.24)] transition hover:scale-[1.01]"
        >
          Login
        </button>
      </form>
    </div>
  );
}
