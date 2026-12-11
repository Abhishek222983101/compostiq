/** Compost phases. One glyph shape each so phase never relies on colour alone. */
export const PHASES = [
  { n: 0, key: "mesophilic", label: "Mesophilic", short: "Warming", does: "Microbes wake up. The unit stirs gently and keeps moisture in band.", color: "var(--warn)", soft: "var(--warn-soft)" },
  { n: 1, key: "thermophilic", label: "Thermophilic", short: "Hot", does: "The batch heats past 55 °C. Pathogens die. Stir on schedule, never spray when too hot.", color: "var(--brand)", soft: "var(--brand-soft)" },
  { n: 2, key: "cooling", label: "Cooling", short: "Cooling", does: "Heat falls toward ambient. Stirring slows. Watch for a stall.", color: "var(--estimate)", soft: "var(--estimate-soft)" },
  { n: 3, key: "curing", label: "Curing", short: "Curing", does: "The batch rests. Ready to inspect when the estimate window opens.", color: "var(--good)", soft: "var(--good-soft)" },
] as const;
export type PhaseKey = (typeof PHASES)[number]["key"];
export const phaseByKey = (k: string | null | undefined) => PHASES.find((p) => p.key === k) ?? PHASES[0];
