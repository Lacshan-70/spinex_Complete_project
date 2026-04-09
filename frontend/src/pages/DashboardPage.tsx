import { motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertRow,
  MLResult,
  Patient,
  Reading,
  api,
  predictZones,
  pushManualReading,
} from "../api";
import { AIAssistant } from "../components/AIAssistant";
import { ManualInputPanel, type InputMode } from "../components/ManualInputPanel";
import { PressureHeatmap } from "../components/PressureHeatmap";
import { Spine3D } from "../components/Spine3D";
import { ZONE_KEYS } from "../zones";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const emptyZones = () =>
  Object.fromEntries(ZONE_KEYS.map((k) => [k, 0.15])) as Record<string, number>;

function clamp01(v: number) {
  if (!Number.isFinite(v)) return 0;
  return Math.min(1, Math.max(0, v));
}

export function DashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const role = localStorage.getItem("spinex_role") || "doctor";
  const fixedPatientId = localStorage.getItem("spinex_patient_id");

  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<string | null>(fixedPatientId);
  const [latest, setLatest] = useState<{
    reading: Reading | null;
    ml: MLResult | null;
  } | null>(null);
  const [history, setHistory] = useState<Reading[]>([]);
  const [alerts, setAlerts] = useState<AlertRow[]>([]);
  const [analytics, setAnalytics] = useState<{
    trend: string;
    avg_peak_pressure: number | null;
    forecast_note: string | null;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [inputMode, setInputMode] = useState<InputMode>("live");
  const [manualZones, setManualZones] = useState<Record<string, number>>(() => emptyZones());
  const [manualMl, setManualMl] = useState<MLResult | null>(null);
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const patientId = role === "patient" ? fixedPatientId : selectedPatient;

  const loadPatients = useCallback(async () => {
    if (role === "patient") return;
    const list = await api<Patient[]>("/api/v1/patients");
    setPatients(list);
    if (!selectedPatient && list.length) {
      setSelectedPatient(list[0].id);
    }
  }, [role, selectedPatient]);

  const poll = useCallback(async () => {
    if (!patientId) return;
    const [lat, hist, als, sum] = await Promise.all([
      api<{ reading: Reading | null; ml: MLResult | null }>(`/api/v1/patients/${patientId}/latest`),
      api<Reading[]>(`/api/v1/patients/${patientId}/readings?limit=80`),
      api<AlertRow[]>(`/api/v1/patients/${patientId}/alerts`),
      api<{
        trend: string;
        avg_peak_pressure: number | null;
        forecast_note: string | null;
      }>(`/api/v1/analytics/patient/${patientId}/summary?days=1`),
    ]);
    setLatest(lat);
    setHistory(hist);
    setAlerts(als);
    setAnalytics(sum);
  }, [patientId]);

  useEffect(() => {
    const pid = searchParams.get("patient");
    if (role === "doctor" && pid) {
      setSelectedPatient(pid);
    }
  }, [searchParams, role]);

  useEffect(() => {
    loadPatients().catch(() => setError("Could not load patients."));
  }, [loadPatients]);

  useEffect(() => {
    if (!patientId) return;
    const id = window.setInterval(() => {
      poll().catch(() => setError("Live feed interrupted."));
    }, 2500);
    poll().catch(() => setError("Could not reach API."));
    return () => clearInterval(id);
  }, [patientId, poll]);

  useEffect(() => {
    if (inputMode !== "manual") return;
    const id = window.setTimeout(() => {
      predictZones(manualZones)
        .then(setManualMl)
        .catch(() => setManualMl(null));
    }, 320);
    return () => clearTimeout(id);
  }, [manualZones, inputMode]);

  const liveZones = latest?.reading?.zones ?? emptyZones();
  const displayZones = inputMode === "manual" ? manualZones : liveZones;
  const displayMl = inputMode === "manual" ? manualMl : latest?.ml ?? null;

  const zoneStats = useMemo(() => {
    const vals = ZONE_KEYS.map((k) => displayZones[k] ?? 0);
    const avg = vals.reduce((a, b) => a + b, 0) / (vals.length || 1);
    const peak = vals.length ? Math.max(...vals) : 0;
    return { avg, peak };
  }, [displayZones]);

  const telemetryAvg =
    inputMode === "live" && latest?.reading
      ? latest.reading.avg_pressure
      : zoneStats.avg;
  const telemetryPeak =
    inputMode === "live" && latest?.reading
      ? latest.reading.max_pressure
      : zoneStats.peak;

  function handleInputModeChange(next: InputMode) {
    setSaveMessage(null);
    if (next === "manual") {
      setManualZones(latest?.reading?.zones ?? emptyZones());
    }
    setInputMode(next);
  }

  function patchManualZone(key: string, value: number) {
    setManualZones((z) => ({ ...z, [key]: clamp01(value) }));
  }

  async function handlePushManual() {
    if (!patientId) {
      setSaveMessage("Select a patient first.");
      return;
    }
    setSaveLoading(true);
    setSaveMessage(null);
    try {
      await pushManualReading(patientId, manualZones);
      setSaveMessage("Saved — manual reading stored and charts will update on next poll.");
      await poll();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Save failed";
      if (msg.includes("no_device") || msg.includes("no device")) {
        setSaveMessage("No device linked to this patient — link a brace in the database or use demo seed.");
      } else {
        setSaveMessage(msg);
      }
    } finally {
      setSaveLoading(false);
    }
  }

  const chartData = useMemo(
    () =>
      history.map((r) => ({
        t: new Date(r.ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        peak: r.max_pressure,
        avg: r.avg_pressure,
      })),
    [history]
  );

  return (
    <div className="relative z-[1] pb-16">
      <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-[linear-gradient(180deg,rgba(7,10,15,0.96),rgba(7,10,15,0.88))] backdrop-blur-2xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.35em] text-cyan-300/85">Monitor</p>
            <h1 className="font-display text-xl font-semibold tracking-tight bg-gradient-to-r from-white to-white/75 bg-clip-text text-transparent">
              Orthosis command
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3 justify-end">
            {role === "doctor" && (
              <select
                className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm outline-none focus:border-cyan-400/40"
                value={selectedPatient ?? ""}
                onChange={(e) => {
                  const v = e.target.value || null;
                  setSelectedPatient(v);
                  if (v) setSearchParams({ patient: v });
                  else setSearchParams({});
                }}
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.display_name}
                  </option>
                ))}
              </select>
            )}
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/60">
              Mode: {role === "doctor" ? "Clinician" : "Patient"}
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 pt-8 space-y-6">
        {error && (
          <div className="rounded-xl border border-yellow-500/30 bg-yellow-500/10 px-4 py-3 text-sm text-yellow-100">
            {error}
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-6">
          <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="lg:col-span-2 space-y-4"
          >
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-white/45">
                  Biomechanical view
                </div>
                <h2 className="font-display text-2xl font-semibold tracking-tight text-white">
                  Live spine map
                </h2>
                <p className="max-w-xl text-sm leading-relaxed text-white/50">
                  Vertebrae + intervertebral discs react to normalized load. Hue shifts cyan → rose under higher
                  pressure.
                </p>
              </div>
              {displayMl && (
                <div className="rounded-2xl border border-cyan-500/20 bg-gradient-to-br from-cyan-500/10 to-violet-600/5 px-5 py-4 text-right shadow-[0_0_40px_rgba(34,211,238,0.08)]">
                  <p className="text-[10px] uppercase tracking-[0.25em] text-white/45">ML posture</p>
                  <p className="font-display text-3xl font-semibold tracking-tight text-cyan-200">
                    {displayMl.posture_label}
                  </p>
                  <p className="mt-1 text-xs text-white/55">
                    Risk{" "}
                    <span className="font-medium text-amber-200/90 capitalize">{displayMl.risk_level}</span>
                  </p>
                </div>
              )}
            </div>

            <ManualInputPanel
              mode={inputMode}
              onModeChange={handleInputModeChange}
              manualZones={manualZones}
              onManualZoneChange={patchManualZone}
              onCopyFromLive={() => setManualZones(liveZones)}
              onResetManual={() => setManualZones(emptyZones())}
              onSaveToServer={handlePushManual}
              saveDisabled={!patientId || inputMode !== "manual"}
              saveLoading={saveLoading}
              saveMessage={saveMessage}
            />

            <Spine3D zones={displayZones} />
            <PressureHeatmap zones={displayZones} />
          </motion.section>

          <motion.aside
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="space-y-4"
          >
            <div className="glass p-5">
              <h3 className="font-display text-sm font-semibold mb-3 text-white/90">Session telemetry</h3>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-white/45">Avg pressure</dt>
                  <dd className="tabular-nums text-spinex-cyan">{telemetryAvg.toFixed(3)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-white/45">Peak</dt>
                  <dd className="tabular-nums text-spinex-rose">{telemetryPeak.toFixed(3)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-white/45">Uneven score</dt>
                  <dd className="tabular-nums">
                    {displayMl ? displayMl.uneven_score.toFixed(4) : "—"}
                  </dd>
                </div>
              </dl>
              {inputMode === "manual" && (
                <p className="mt-3 text-[10px] leading-relaxed text-violet-200/70 border-t border-white/5 pt-3">
                  Manual mode: telemetry and ML follow the sliders. History below still reflects stored server
                  readings until you push.
                </p>
              )}
              {displayMl?.brace_adjustments?.length ? (
                <ul className="mt-4 space-y-2 text-xs text-white/70 border-t border-white/5 pt-3">
                  {displayMl.brace_adjustments.map((s) => (
                    <li key={s}>• {s}</li>
                  ))}
                </ul>
              ) : null}
            </div>

            <div className="glass p-5">
              <h3 className="font-display text-sm font-semibold mb-2">Predictive analytics</h3>
              {analytics ? (
                <div className="text-sm space-y-1">
                  <p className="text-white/50">24h trend</p>
                  <p className="font-medium capitalize">
                    {(analytics.trend ?? "").replace(/_/g, " ")}
                  </p>
                  {analytics.avg_peak_pressure != null && (
                    <p className="text-white/60 text-xs">Avg peak: {analytics.avg_peak_pressure.toFixed(3)}</p>
                  )}
                  {analytics.forecast_note && (
                    <p className="text-xs text-amber-200/90 mt-2">{analytics.forecast_note}</p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-white/45">Collecting samples…</p>
              )}
            </div>
          </motion.aside>
        </div>

        <section className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 glass p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h3 className="font-display text-sm font-semibold">Pressure history</h3>
              <div className="flex flex-col items-end gap-1">
                <span className="text-[10px] text-white/40">Rolling window</span>
                {inputMode === "manual" && (
                  <span className="text-[10px] text-violet-200/70">Chart = server data; 3D = manual sliders</span>
                )}
              </div>
            </div>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="fillPeak" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#00f0ff" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#00f0ff" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="t" stroke="#64748b" tick={{ fontSize: 10 }} />
                  <YAxis domain={[0, 1]} stroke="#64748b" tick={{ fontSize: 10 }} />
                  <Tooltip
                    contentStyle={{ background: "#0d1219", border: "1px solid rgba(255,255,255,0.08)" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="peak"
                    stroke="#00f0ff"
                    fillOpacity={1}
                    fill="url(#fillPeak)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-4">
            <AIAssistant patientId={patientId} latestMl={displayMl} />
            <div className="glass p-5 max-h-[280px] overflow-y-auto scroll-thin">
              <h3 className="font-display text-sm font-semibold mb-3">Alerts</h3>
              {alerts.length === 0 ? (
                <p className="text-sm text-white/45">No active alerts.</p>
              ) : (
                <ul className="space-y-3">
                  {alerts.map((a) => (
                    <li
                      key={a.id}
                      className="rounded-xl border border-white/5 bg-black/20 px-3 py-2 text-xs text-white/75"
                    >
                      <span className="text-[10px] uppercase tracking-wide text-spinex-warn">{a.severity}</span>
                      <p className="mt-1">{a.message}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
