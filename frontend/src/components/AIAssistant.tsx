import { motion } from "framer-motion";
import { FormEvent, useState } from "react";
import { api, MLResult } from "../api";

export function AIAssistant({
  patientId,
  latestMl,
}: {
  patientId: string | null;
  latestMl: MLResult | null;
}) {
  const [input, setInput] = useState("");
  const [reply, setReply] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;
    setLoading(true);
    try {
      const res = await api<{ reply: string; model: string }>("/api/v1/assistant/chat", {
        method: "POST",
        json: {
          message: input,
          context: { patient_id: patientId, latest_ml: latestMl },
        },
      });
      setReply(res.reply);
    } catch {
      setReply("Assistant unavailable. Check API connection.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="glass p-5 flex flex-col gap-4 h-full min-h-[220px]">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-widest text-spinex-cyan/80">Clinical copilot</p>
          <h3 className="font-display text-lg font-semibold">AI assistant</h3>
        </div>
        <span className="text-[10px] px-2 py-1 rounded-full bg-white/5 border border-white/10 text-white/50">
          rules + context
        </span>
      </div>
      <form onSubmit={onSubmit} className="flex gap-2">
        <input
          className="flex-1 rounded-xl bg-black/30 border border-white/10 px-3 py-2 text-sm outline-none focus:border-spinex-cyan/40"
          placeholder="Ask about strap balance, risk, or follow-up…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl px-4 py-2 text-sm bg-spinex-cyan/20 border border-spinex-cyan/40 text-spinex-cyan hover:bg-spinex-cyan/30 transition disabled:opacity-50"
        >
          {loading ? "…" : "Send"}
        </button>
      </form>
      {reply && (
        <motion.p
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-sm text-white/80 leading-relaxed border-t border-white/5 pt-3"
        >
          {reply}
        </motion.p>
      )}
    </div>
  );
}
