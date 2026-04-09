/** Order matches firmware / backend zone keys (cephalad → caudad). */
export const ZONE_KEYS = [
  "cervical",
  "thoracic_upper",
  "thoracic_mid",
  "thoracic_lower",
  "lumbar_upper",
  "lumbar_mid",
  "lumbar_lower",
  "sacral",
] as const;

export const ZONE_LABELS: Record<(typeof ZONE_KEYS)[number], string> = {
  cervical: "C",
  thoracic_upper: "T↑",
  thoracic_mid: "T",
  thoracic_lower: "T↓",
  lumbar_upper: "L↑",
  lumbar_mid: "L",
  lumbar_lower: "L↓",
  sacral: "S",
};
