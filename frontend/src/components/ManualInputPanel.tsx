import { motion } from "framer-motion";
import { ZONE_KEYS, ZONE_LABELS } from "../zones";

export type InputMode = "live" | "manual";

type Props = {
  mode: InputMode;
  onModeChange: (mode: InputMode) => void;
  manualZones: Record<string, number>;
  onManualZoneChange: (key: string, value: number) => void;
  onCopyFromLive: () => void;
  onResetManual: () => void;
  onSaveToServer: () => void;
  saveDisabled: boolean;
  saveLoading: boolean;
  saveMessage: string | null;
};

export function ManualInputPanel({
  mode,
  onModeChange,
  manualZones,
  onManualZoneChange,
  onCopyFromLive,
  onResetManual,
  onSaveToServer,
  saveDisabled,
  saveLoading,
  saveMessage,
}: Props) {
  return (
    <div className="glass overflow-hidden p-0">
      <div className="border-b border-white/[0.06] bg-white/[0.02] px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.25em] text-white/45">Data source</p>
            <h3 className="font-display text-sm font-semibold text-white/95">Manual simulation</h3>
          </div>
          <div className="flex rounded-xl border border-white/10 bg-black/30 p-1">
            <button
              type="button"
              onClick={() => onModeChange("live")}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                mode === "live"
                  ? "bg-cyan-500/20 text-cyan-200 shadow-[0_0_20px_rgba(34,211,238,0.12)]"
                  : "text-white/45 hover:text-white/70"
              }`}
            >
              Live device
            </button>
            <button
              type="button"
              onClick={() => onModeChange("manual")}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                mode === "manual"
                  ? "bg-violet-500/20 text-violet-100 shadow-[0_0_20px_rgba(168,85,247,0.12)]"
                  : "text-white/45 hover:text-white/70"
              }`}
            >
              Manual input
            </button>
          </div>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-white/45">
          {mode === "live"
            ? "Visualization follows the latest reading from the API (brace / simulator)."
            : "Adjust zone loads locally. ML updates automatically; you can optionally push a row to the server as a manual reading."}
        </p>
      </div>

      {mode === "manual" && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          transition={{ duration: 0.25 }}
          className="space-y-4 px-5 py-4"
        >
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onCopyFromLive}
              className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-white/75 hover:border-cyan-400/35 hover:text-white"
            >
              Copy from live
            </button>
            <button
              type="button"
              onClick={onResetManual}
              className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-white/75 hover:border-white/20 hover:text-white"
            >
              Reset neutral
            </button>
            <button
              type="button"
              disabled={saveDisabled || saveLoading}
              onClick={onSaveToServer}
              className="ml-auto rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-200/90 hover:bg-emerald-500/15 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {saveLoading ? "Saving…" : "Push to server"}
            </button>
          </div>
          {saveMessage && (
            <p className="text-xs text-amber-200/90">{saveMessage}</p>
          )}

          <div className="grid max-h-[min(52vh,520px)] gap-3 overflow-y-auto pr-1 scroll-thin sm:grid-cols-2">
            {ZONE_KEYS.map((k) => {
              const v = manualZones[k] ?? 0;
              return (
                <label
                  key={k}
                  className="group rounded-xl border border-white/[0.06] bg-black/25 p-3 hover:border-cyan-400/20"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-white/50">
                      {ZONE_LABELS[k]} · {k.replace(/_/g, " ")}
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={1}
                      step={0.01}
                      value={Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0}
                      onChange={(e) => onManualZoneChange(k, Number(e.target.value))}
                      className="w-20 rounded-lg border border-white/10 bg-black/40 px-2 py-1 text-right font-mono text-xs text-cyan-100 outline-none focus:border-cyan-400/40"
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.005}
                    value={v}
                    onChange={(e) => onManualZoneChange(k, Number(e.target.value))}
                    className="mt-3 h-1.5 w-full cursor-pointer accent-cyan-400"
                  />
                </label>
              );
            })}
          </div>
        </motion.div>
      )}
    </div>
  );
}
