import { motion } from "framer-motion";
import { FormEvent, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { createPatient } from "../api";

export function NewPatientPage() {
  const role = localStorage.getItem("spinex_role") || "doctor";
  const nav = useNavigate();
  const [displayName, setDisplayName] = useState("");
  const [externalRef, setExternalRef] = useState("");
  const [notes, setNotes] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (role === "patient") {
    return <Navigate to="/dashboard" replace />;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErr(null);
    const name = displayName.trim();
    if (!name) {
      setErr("Display name is required.");
      return;
    }
    setLoading(true);
    try {
      const res = await createPatient({
        display_name: name,
        external_ref: externalRef.trim() || null,
        notes: notes.trim() || null,
      });
      nav(`/dashboard?patient=${encodeURIComponent(res.id)}`, { replace: false });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not create patient.";
      setErr(msg.includes("forbidden") ? "Your account cannot register patients." : msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-6 md:p-10">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-[10px] uppercase tracking-[0.25em] text-white/40">Clinical intake</p>
        <h1 className="font-display text-2xl font-semibold text-white">Register patient</h1>
        <p className="mt-2 max-w-xl text-sm text-white/50">
          Manually add a subject for monitoring. Link a brace device in the database (or seed) before ingest or
          manual pressure pushes.
        </p>
      </motion.div>

      <motion.form
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.05 }}
        onSubmit={onSubmit}
        className="mt-10 max-w-xl space-y-6 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6 md:p-8"
      >
        <div>
          <label className="block text-xs font-medium text-white/50">Display name *</label>
          <input
            required
            className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/35 px-4 py-3 text-sm text-white outline-none focus:border-cyan-400/40"
            placeholder="e.g. Priya K."
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-white/50">Hospital MRN / external ID</label>
          <input
            className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/35 px-4 py-3 text-sm text-white outline-none focus:border-cyan-400/40"
            placeholder="Optional — for EMR cross-reference"
            value={externalRef}
            onChange={(e) => setExternalRef(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-white/50">Clinical notes</label>
          <textarea
            rows={4}
            className="mt-1.5 w-full resize-y rounded-xl border border-white/10 bg-black/35 px-4 py-3 text-sm text-white outline-none focus:border-cyan-400/40"
            placeholder="Diagnosis summary, brace type, precautions…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        {err && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
            {err}
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-gradient-to-r from-cyan-500/90 to-cyan-600/80 px-6 py-3 text-sm font-semibold text-[#041018] hover:opacity-95 disabled:opacity-50"
          >
            {loading ? "Saving…" : "Create patient"}
          </button>
          <Link
            to="/patients"
            className="rounded-xl border border-white/15 px-6 py-3 text-sm font-medium text-white/75 hover:border-white/25"
          >
            Cancel
          </Link>
        </div>
      </motion.form>
    </div>
  );
}
