import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { fetchMe } from "../api";

export function SettingsPage() {
  const [email, setEmail] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [patientId, setPatientId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    fetchMe()
      .then((m) => {
        setEmail(m.email);
        setRole(m.role);
        setPatientId(m.patient_id);
      })
      .catch(() => setErr("Could not load profile."));
  }, []);

  return (
    <div className="p-6 md:p-10">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display text-2xl font-semibold text-white">Settings</h1>
        <p className="mt-1 text-sm text-white/45">Session and account context.</p>
      </motion.div>

      {err && (
        <div className="mt-6 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
          {err}
        </div>
      )}

      <div className="mt-8 max-w-md space-y-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-white/35">Email</p>
          <p className="mt-1 text-sm text-white/90">{email ?? "—"}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-widest text-white/35">Role</p>
          <p className="mt-1 text-sm capitalize text-white/90">{role ?? "—"}</p>
        </div>
        {patientId && (
          <div>
            <p className="text-[10px] uppercase tracking-widest text-white/35">Linked patient ID</p>
            <p className="mt-1 font-mono text-xs text-white/60">{patientId}</p>
          </div>
        )}
        <div>
          <p className="text-[10px] uppercase tracking-widest text-white/35">API</p>
          <p className="mt-1 font-mono text-xs text-white/45 break-all">
            {import.meta.env.VITE_API_URL || "(same origin / Vite proxy)"}
          </p>
        </div>
      </div>
    </div>
  );
}
