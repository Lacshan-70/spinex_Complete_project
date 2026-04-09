import { motion } from "framer-motion";
import type { CSSProperties } from "react";
import { ZONE_KEYS, ZONE_LABELS } from "../zones";

function heatStyles(v: number) {
  const t = Math.min(1, Math.max(0, v));
  const glow = 8 + t * 28;
  return {
    background: `linear-gradient(145deg, 
      rgba(8, 15, 28, 0.95) 0%, 
      rgba(15, 23, 42, 0.88) 40%,
      rgba(12, 74, 110, ${0.25 + t * 0.45}) 100%)`,
    boxShadow: `
      inset 0 1px 0 rgba(255,255,255,0.06),
      0 0 ${glow}px rgba(34, 211, 238, ${0.08 + t * 0.35}),
      0 0 ${glow * 0.5}px rgba(168, 85, 247, ${t * 0.15})`,
    borderColor: t > 0.72 ? "rgba(251, 113, 133, 0.45)" : "rgba(34, 211, 238, 0.22)",
  } as CSSProperties;
}

export function PressureHeatmap({ zones }: { zones: Record<string, number> }) {
  return (
    <div className="relative">
      <div className="pointer-events-none absolute -inset-px rounded-2xl bg-gradient-to-br from-cyan-500/20 via-transparent to-violet-500/15 opacity-80" />
      <div className="relative grid grid-cols-4 gap-2.5 rounded-2xl border border-white/[0.06] bg-black/20 p-2 backdrop-blur-sm">
        {ZONE_KEYS.map((k) => {
          const v = zones[k] ?? 0;
          return (
            <motion.div
              key={k}
              initial={false}
              animate={{
                scale: 1,
                opacity: 1,
              }}
              whileHover={{ scale: 1.02, y: -1 }}
              transition={{ type: "spring", stiffness: 420, damping: 28 }}
              className="relative overflow-hidden rounded-xl border p-3.5 min-h-[84px] flex flex-col justify-between"
              style={heatStyles(v)}
            >
              <div
                className="pointer-events-none absolute inset-0 opacity-[0.12]"
                style={{
                  background: `linear-gradient(110deg, transparent 40%, rgba(34,211,238,${0.15 + v * 0.5}) 50%, transparent 60%)`,
                  backgroundSize: "200% 100%",
                  animation: "shimmer 4s ease-in-out infinite",
                }}
              />
              <span className="relative text-[10px] font-medium uppercase tracking-[0.15em] text-white/55">
                {ZONE_LABELS[k]}
              </span>
              <span className="relative font-display text-xl font-semibold tabular-nums tracking-tight text-white">
                {v.toFixed(2)}
              </span>
              <div
                className="relative mt-2 h-1 w-full overflow-hidden rounded-full bg-white/5"
                title="Load intensity"
              >
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-cyan-300 to-rose-400"
                  initial={false}
                  animate={{ width: `${Math.min(100, v * 100)}%` }}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
