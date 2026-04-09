import { motion } from "framer-motion";
import { Link } from "react-router-dom";

export function LandingPage() {
  const authed = Boolean(localStorage.getItem("spinex_token"));

  return (
    <div className="mx-auto max-w-6xl px-6 py-16 md:py-24">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="text-center"
      >
        <p className="mb-4 text-xs font-medium uppercase tracking-[0.35em] text-cyan-400/90">Clinical IoT</p>
        <h1 className="font-display text-4xl font-semibold tracking-tight text-white md:text-6xl">
          Spinal orthosis,
          <br />
          <span className="bg-gradient-to-r from-cyan-300 to-violet-300 bg-clip-text text-transparent">
            measured in real time
          </span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-white/55">
          SPINEX streams pressure from embedded FSR sensors through ESP32, runs ML posture analysis, and gives
          clinicians a live 3D view — reducing guesswork in brace fitting and follow-up.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          {authed ? (
            <Link
              to="/dashboard"
              className="rounded-2xl bg-gradient-to-r from-cyan-500/90 to-cyan-600/80 px-8 py-3.5 text-sm font-semibold text-[#041018] shadow-[0_0_40px_rgba(34,211,238,0.25)] hover:opacity-95"
            >
              Open dashboard
            </Link>
          ) : (
            <Link
              to="/login"
              className="rounded-2xl bg-gradient-to-r from-cyan-500/90 to-cyan-600/80 px-8 py-3.5 text-sm font-semibold text-[#041018] shadow-[0_0_40px_rgba(34,211,238,0.25)] hover:opacity-95"
            >
              Sign in to console
            </Link>
          )}
          <Link
            to="/about"
            className="rounded-2xl border border-white/15 px-8 py-3.5 text-sm font-medium text-white/80 hover:border-cyan-400/35"
          >
            How it works
          </Link>
          <Link
            to="/resources"
            className="rounded-2xl border border-white/15 px-8 py-3.5 text-sm font-medium text-white/80 hover:border-cyan-400/35"
          >
            Resources
          </Link>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="mt-24 grid gap-6 md:grid-cols-3"
      >
        {[
          {
            t: "Wearable layer",
            d: "FSR matrix on the brace captures load per spinal zone with comfortable, low-cost sensing.",
          },
          {
            t: "Edge + cloud",
            d: "ESP32 batches readings over WiFi; Flask API stores time-series and serves the React dashboard.",
          },
          {
            t: "ML + alerts",
            d: "RandomForest posture labels, uneven-pressure detection, and clinician-facing alert rules.",
          },
        ].map((x, i) => (
          <div
            key={x.t}
            className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
          >
            <p className="text-[10px] font-medium uppercase tracking-widest text-violet-300/80">0{i + 1}</p>
            <h2 className="mt-2 font-display text-lg font-semibold text-white">{x.t}</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/50">{x.d}</p>
          </div>
        ))}
      </motion.div>
    </div>
  );
}
