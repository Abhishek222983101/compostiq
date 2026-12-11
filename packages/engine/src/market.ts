/** Grade, price band, buyer match, germination index, CO₂e estimate. Numbers come from data/*.json with a source and a verified flag. */
export type Grade = "A" | "B" | "C" | null;
export type GradeEvidence = { grade: Grade; evidence: string[]; listable: boolean; note: string };

export const GI_PASS = 80; // germination index threshold [ASSUMED, Q-09]

/** Germination index (%) = (Gs/Gc) × (Ls/Lc) × 100: seeds germinated and root length in compost extract vs control. */
export function germinationIndex(g: { seeds: number; germ_sample: number; germ_control: number; root_sample_mm: number; root_control_mm: number }): number | null {
  if (g.seeds <= 0 || g.germ_control <= 0 || g.root_control_mm <= 0) return null;
  return Math.round((g.germ_sample / g.germ_control) * (g.root_sample_mm / g.root_control_mm) * 1000) / 10;
}

/** A: lab report meets FCO. B: germination index passes and inspection passed. C: inspection only (internal reuse, not listable). No "certified" wording without a lab report. */
export function gradeBatch(x: { inspection_passed: boolean; gi: number | null; lab?: { meets_fco: boolean; fco_version: string; lab_name: string } | null }): GradeEvidence {
  if (!x.inspection_passed) return { grade: null, evidence: ["No passed inspection yet."], listable: false, note: "A passed inspection is needed before any grade." };
  const ev = ["Inspection passed (colour, smell, texture, temperature)."];
  if (x.gi !== null) ev.push(`Germination index ${x.gi.toFixed(0)} % (pass ≥ ${GI_PASS} %, assumed threshold).`);
  if (x.lab?.meets_fco) { ev.push(`Lab report from ${x.lab.lab_name} meets FCO (${x.lab.fco_version}).`); return { grade: "A", evidence: ev, listable: true, note: "Lab-backed. May be described as meeting FCO, citing the report." }; }
  if (x.gi !== null && x.gi >= GI_PASS) return { grade: "B", evidence: ev, listable: true, note: "Tested by germination and inspection. Not lab-certified; do not describe it as certified." };
  return { grade: "C", evidence: ev, listable: false, note: "Inspection only. For the society's own garden, not for sale." };
}

export type PriceTable = { verified: boolean; note: string; per_kg: Record<"A" | "B", { low: number; high: number }> };
export function priceBand(grade: Grade, t: PriceTable) {
  if (grade !== "A" && grade !== "B") return null;
  return { ...t.per_kg[grade], label: t.verified ? "Price" : "Indicative", verified: t.verified, note: t.note };
}

export type Buyer = { id: string; name: string; kind: string; lat: number; lng: number; min_kg: number; max_kg: number; grades: string[]; reliability: number; demo: boolean };
export const haversineKm = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const R = 6371, r = (d: number) => (d * Math.PI) / 180;
  const dl = r(b.lat - a.lat), dg = r(b.lng - a.lng);
  const h = Math.sin(dl / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dg / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
export function matchBuyers(listing: { grade: "A" | "B"; qty_kg: number; society: { lat: number; lng: number } }, buyers: Buyer[]) {
  return buyers.map((b) => {
    const km = haversineKm(listing.society, b);
    const gradeOk = b.grades.includes(listing.grade);
    const qtyOk = listing.qty_kg >= b.min_kg;
    const score = (gradeOk ? 40 : 0) + (qtyOk ? 25 : 8) + Math.max(0, 25 - km) + b.reliability * 10;
    const reasons = [gradeOk ? `Buys grade ${listing.grade}` : `Doesn't buy grade ${listing.grade}`, `${km.toFixed(0)} km away`, qtyOk ? `Wants at least ${b.min_kg} kg, you have ${listing.qty_kg} kg` : `Wants at least ${b.min_kg} kg, you only have ${listing.qty_kg} kg`, `Reliability ${(b.reliability * 100).toFixed(0)} %`];
    return { buyer: b, score: Math.round(score), km: Math.round(km * 10) / 10, reasons };
  }).sort((a, b) => b.score - a.score);
}

export type Factors = { landfill_doc: number; docf: number; f: number; compost_ch4_g_per_kg: number; gwp_ch4: number; verified: boolean; source: string };
/** Avoided CO₂e as a RANGE and an estimate: IPCC first-order landfill methane minus composting emissions. Constants are flagged unverified (Q-08). */
export function co2eAvoided(wet_kg: number, f: Factors) {
  const ch4_landfill = f.landfill_doc * f.docf * f.f * (16 / 12); // kg CH4 per kg waste
  const ch4_net = Math.max(0, ch4_landfill - f.compost_ch4_g_per_kg / 1000);
  const mid = wet_kg * ch4_net * f.gwp_ch4;
  return { kind: "estimate" as const, low: Math.round(mid * 0.4), mid: Math.round(mid), high: Math.round(mid), unit: "kg CO₂e", verified: f.verified, method: `IPCC first-order landfill methane (DOC ${f.landfill_doc}, DOCf ${f.docf}, F ${f.f}) minus composting emissions ${f.compost_ch4_g_per_kg} g CH₄/kg, × GWP ${f.gwp_ch4}. Low case assumes 60 % gas capture or oxidation.`, source: f.source };
}
