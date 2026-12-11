import { Cpu, Brain, ShieldCheck, type LucideIcon } from "lucide-react";

export const HOW_NAV: { href: string; label: string; hint: string; icon: LucideIcon }[] = [
  { href: "/how/unit", label: "The unit", hint: "Sensors, safety interlocks, signed readings", icon: Cpu },
  { href: "/how/engine", label: "The engine", hint: "Phase, maturity range, anomalies, moisture maths", icon: Brain },
  { href: "/how/passport", label: "The passport", hint: "A hash chain anyone can verify", icon: ShieldCheck },
];
export const TOP_NAV = [
  { href: "/live", label: "Live" },
  { href: "/batches", label: "Batches" },
  { href: "/correct", label: "Correct" },
  { href: "/drill", label: "Drill" },
  { href: "/proofs", label: "Proofs" },
];
export const MORE_NAV = [
  { href: "/market", label: "Market", hint: "Finished compost with its proof" },
  { href: "/s/PWI", label: "Society", hint: "Dashboard and compliance pack" },
  { href: "/impact", label: "Impact", hint: "Processed, produced, CO₂e estimate" },
  { href: "/fleet", label: "Fleet", hint: "Every unit, real and simulated" },
  { href: "/ops", label: "Operator", hint: "Today's tasks, phone-first" },
  { href: "/status", label: "Status", hint: "Is it all alive right now" },
  { href: "/model", label: "Model card", hint: "How the estimate is made" },
  { href: "/verify", label: "Verify a passport", hint: "Check a batch in your browser" },
  { href: "/roadmap", label: "Roadmap", hint: "Built, simulated, future scope" },
];
export const TOUR_HREF = "/live?tour=1";
