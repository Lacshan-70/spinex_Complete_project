import { motion } from "framer-motion";
import { FormEvent, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { login } from "../api";

export function LoginPage() {
  const nav = useNavigate();
  const loc = useLocation();
  const from = (loc.state as { from?: string } | null)?.from || "/dashboard";
  const [email, setEmail] = useState("doctor@spinex.local");
  const [password, setPassword] = useState("spinex-demo-2026");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      const res = await login(email, password);
      localStorage.setItem("spinex_token", res.access_token);
      localStorage.setItem("spinex_role", res.role);
      if (res.patient_id) {
        localStorage.setItem("spinex_patient_id", res.patient_id);
      } else {
        localStorage.removeItem("spinex_patient_id");
      }
      nav(from, { replace: true });
    } catch {
      setErr("Invalid credentials or server unreachable.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md glass p-10 shadow-neon"
      >
        <div className="mb-8">
          <p className="text-xs uppercase tracking-[0.3em] text-spinex-cyan/80 mb-2">SPINEX</p>
          <h1 className="font-display text-3xl font-semibold text-white">Clinical access</h1>
          <p className="text-sm text-white/50 mt-2">Smart spinal orthosis monitoring</p>
        </div>
        <form onSubmit={onSubmit} className="space-y-5">
          <div>
            <label className="block text-xs text-white/40 mb-1.5">Email</label>
            <input
              className="w-full rounded-xl bg-black/30 border border-white/10 px-4 py-3 text-sm outline-none focus:border-spinex-cyan/50 transition"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
            />
          </div>
          <div>
            <label className="block text-xs text-white/40 mb-1.5">Password</label>
            <input
              type="password"
              className="w-full rounded-xl bg-black/30 border border-white/10 px-4 py-3 text-sm outline-none focus:border-spinex-cyan/50 transition"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>
          {err && <p className="text-sm text-spinex-rose">{err}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-spinex-cyan/90 to-spinex-violet/90 py-3 font-medium text-spinex-bg hover:opacity-95 transition disabled:opacity-50"
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
