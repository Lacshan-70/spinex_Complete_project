import { motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { DeviceRow, fetchDevices } from "../api";

export function DevicesPage() {
  const role = localStorage.getItem("spinex_role") || "doctor";
  const [rows, setRows] = useState<DeviceRow[]>([]);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(() => {
    fetchDevices()
      .then(setRows)
      .catch(() => setErr("Could not load devices."));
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
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display text-2xl font-semibold text-white">Devices</h1>
        <p className="mt-1 text-sm text-white/45">ESP32 units and last-seen telemetry.</p>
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
              <th className="px-5 py-3 font-medium">Serial</th>
              <th className="px-5 py-3 font-medium">Patient</th>
              <th className="px-5 py-3 font-medium">Last seen</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((d) => (
              <tr key={d.id} className="border-b border-white/[0.04] text-white/80 last:border-0">
                <td className="px-5 py-4 font-medium text-white/95">{d.name}</td>
                <td className="px-5 py-4 font-mono text-xs text-white/55">{d.serial}</td>
                <td className="px-5 py-4 text-white/50">
                  {d.patient_id ? (
                    <Link
                      to={`/dashboard?patient=${encodeURIComponent(d.patient_id)}`}
                      className="text-cyan-400/90 hover:text-cyan-300"
                    >
                      Linked
                    </Link>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-5 py-4 text-white/45">
                  {d.last_seen_at ? new Date(d.last_seen_at).toLocaleString() : "Never"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && !err && (
          <p className="px-5 py-10 text-center text-sm text-white/40">No devices registered.</p>
        )}
      </div>
    </div>
  );
}
