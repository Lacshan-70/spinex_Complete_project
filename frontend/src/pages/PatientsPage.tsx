import { motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Patient, api } from "../api";

export function PatientsPage() {
  const role = localStorage.getItem("spinex_role") || "doctor";
  const [rows, setRows] = useState<Patient[]>([]);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(() => {
    api<Patient[]>("/api/v1/patients")
      .then(setRows)
      .catch(() => setErr("Could not load patients."));
  }, []);

  useEffect(() => {
    if (role === "patient") return;
    load();
  }, [role, load]);

  if (role === "patient") {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="p-6 md:p-10">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <h1 className="font-display text-2xl font-semibold text-white">Patients</h1>
          <p className="mt-1 text-sm text-white/45">Subjects linked to devices and telemetry.</p>
        </div>
        <Link
          to="/patients/new"
          className="rounded-xl bg-gradient-to-r from-cyan-500/85 to-cyan-600/75 px-5 py-2.5 text-sm font-semibold text-[#041018] hover:opacity-95"
        >
          + Register patient
        </Link>
      </motion.div>

      {err && (
        <div className="mt-6 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
          {err}
        </div>
      )}

      <div className="mt-8 overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02]">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/[0.06] text-[10px] uppercase tracking-widest text-white/40">
              <th className="px-5 py-3 font-medium">Name</th>
              <th className="px-5 py-3 font-medium">MRN / ref</th>
              <th className="px-5 py-3 font-medium">Since</th>
              <th className="px-5 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-b border-white/[0.04] text-white/80 last:border-0">
                <td className="px-5 py-4 font-medium text-white/95">{p.display_name}</td>
                <td className="px-5 py-4 text-white/50">{p.external_ref ?? "—"}</td>
                <td className="px-5 py-4 text-white/45">
                  {new Date(p.created_at).toLocaleDateString()}
                </td>
                <td className="px-5 py-4">
                  <Link
                    to={`/dashboard?patient=${encodeURIComponent(p.id)}`}
                    className="text-cyan-400/90 hover:text-cyan-300"
                  >
                    Open monitor
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && !err && (
          <p className="px-5 py-10 text-center text-sm text-white/40">No patients yet.</p>
        )}
      </div>
    </div>
  );
}
