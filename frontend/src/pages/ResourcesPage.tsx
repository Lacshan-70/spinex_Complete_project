import { motion } from "framer-motion";
import { Link } from "react-router-dom";

export function ResourcesPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16 md:py-20">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display text-3xl font-semibold text-white">Resources</h1>
        <p className="mt-4 text-sm leading-relaxed text-white/55">
          Deployment checklist for SPINEX prototypes: flash ESP32 with WiFi and API key, run the Flask backend with
          seeded DB, start the React app, optionally stream synthetic data with <code className="text-cyan-300/90">python tools/simulate_device.py</code>.
        </p>
        <ul className="mt-8 list-inside list-disc space-y-3 text-sm text-white/50">
          <li>Firmware: eight ADC channels mapped to spinal zones (see firmware folder).</li>
          <li>Backend: JWT for dashboard; device API key for ingest.</li>
          <li>Manual patient entry: console → Register patient (clinician accounts).</li>
        </ul>
        <div className="mt-10 flex flex-wrap gap-4">
          <Link
            to="/login"
            className="rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-5 py-2.5 text-sm font-medium text-cyan-100"
          >
            Sign in
          </Link>
          <Link to="/about" className="rounded-xl border border-white/15 px-5 py-2.5 text-sm text-white/75">
            About
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
