import { motion } from "framer-motion";
import { Link } from "react-router-dom";

export function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16 md:py-20">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display text-3xl font-semibold text-white md:text-4xl">About SPINEX</h1>
        <p className="mt-6 text-base leading-relaxed text-white/55">
          SPINEX (Smart Spinal Orthosis Monitoring) is a reference stack for research and hackathons: flexible
          pressure sensors on a brace, an ESP32 for sampling and upload, a Python API with SQLite or PostgreSQL,
          and a React dashboard with 3D visualization and manual simulation for demos without hardware.
        </p>
        <h2 className="mt-10 font-display text-xl font-semibold text-white/95">Architecture</h2>
        <ul className="mt-4 list-inside list-disc space-y-2 text-sm text-white/50">
          <li>Ingest via REST (device API key) or manual entry from the console</li>
          <li>Scikit-learn model for posture / uneven-load labels</li>
          <li>JWT roles: clinician vs patient-scoped views</li>
        </ul>
        <p className="mt-10 text-sm text-white/40">
          This UI is a multipage site: public home and about, authenticated monitor and patient list.
        </p>
        <div className="mt-10">
          <Link to="/dashboard" className="text-sm font-medium text-cyan-400 hover:text-cyan-300">
            ← Back to dashboard
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
