/** The judge tour: order, and one sentence of what to look at on each page. */
export const TOUR = [
  { href: "/live", label: "Live", look: "The real unit and five simulated ones, readings arriving as they are signed." },
  { href: "/b/PWI-A-0042", label: "Batch", look: "The phase, the temperature curve and an estimate shown as a range with reasons." },
  { href: "/correct", label: "Correct", look: "Too dry: the unit asks, a person approves, the unit sprays and checks again." },
  { href: "/drill", label: "Drill", look: "Open the lid mid-stir. The motor stops. Unsafe commands are refused." },
  { href: "/p/PWI-A-0041", label: "Passport", look: "Press Verify. Then break the chain and see exactly where it breaks." },
  { href: "/market", label: "Market", look: "Finished compost with its grade, its evidence and suggested buyers." },
  { href: "/s/PWI", label: "Society", look: "Totals traced to passports, and the compliance pack." },
  { href: "/proofs", label: "Proofs", look: "Every problem-statement line, with a link that opens." },
] as const;
export const TOUR_KEY = "compostiq.tour";
export const STEP_DONE = "compostiq:step-done";
