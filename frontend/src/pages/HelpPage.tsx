import { motion } from "framer-motion";
import { Link } from "react-router-dom";

const sections = [
  {
    title: "Live vs manual",
    body: "Use Live device when the brace is streaming data. Manual simulation lets you drag zone sliders for demos without hardware — push to server records a reading if a device is linked.",
  },
  {
    title: "Patients & devices",
    body: "Register subjects under Patients → Register patient. Each ingest needs a device row tied to that patient (see Devices and backend seed).",
  },
  {
    title: "Alerts",
    body: "Peak and uneven-pressure rules fire server-side alerts. Acknowledge from the monitor when you have reviewed them.",
  },
];

export function HelpPage() {
  return (
    <div className="p-6 md:p-10">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display text-2xl font-semibold text-white">Help & workflow</h1>
        <p className="mt-2 max-w-2xl text-sm text-white/50">
          Quick reference for SPINEX console operators and clinicians in demo environments.
        </p>
      </motion.div>

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        {sections.map((s, i) => (
          <div
            key={s.title}
            className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6"
          >
            <p className="text-[10px] font-medium uppercase tracking-widest text-cyan-400/70">
              {String(i + 1).padStart(2, "0")}
            </p>
            <h2 className="mt-2 font-display text-lg font-semibold text-white/95">{s.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/50">{s.body}</p>
          </div>
        ))}
      </div>

      <p className="mt-10 text-sm text-white/40">
        More detail:{" "}
        <Link to="/resources" className="text-cyan-400 hover:text-cyan-300">
          Resources
        </Link>{" "}
        ·{" "}
        <Link to="/about" className="text-cyan-400 hover:text-cyan-300">
          About
        </Link>
      </p>
    </div>
  );
}
