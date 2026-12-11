import { getSociety } from "@/lib/server/repo";
import { errorResponse, HttpError, requireSociety } from "@/lib/server/auth";

const cell = (v: unknown) => { let s = v === null || v === undefined ? "" : String(v); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
/** CSV of weighed records. Cells that start with = + - @ are prefixed so a spreadsheet never runs them as a formula. */
export async function GET(_: Request, { params }: { params: Promise<{ society: string }> }) {
  try {
    const { society } = await params;
    if (!/^[A-Z]{3}$/.test(society)) throw new HttpError(400, "Bad society code.");
    await requireSociety(society, "society_admin", "platform_admin", "operator");
    const d = await getSociety(society);
    if (!d) throw new HttpError(404, "No such society.");
    const base = process.env.APP_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "https://compostiq.vercel.app";
    const rows = [["batch", "stage", "opened_at", "harvested_at", "start_mass_kg", "finished_mass_kg", "grade", "passport_url"], ...d.batches.map((b) => [b.code, b.stage, b.opened_at, b.harvested_at, b.start_mass_g ? b.start_mass_g / 1000 : "", b.final_mass_g ? b.final_mass_g / 1000 : "", b.grade, `${base}/p/${b.code}`])];
    rows.push([], ["TOTAL wet waste processed kg", d.processed_kg], ["TOTAL compost produced kg", d.produced_kg], ["CO2e avoided estimate low-high kg", `${d.co2e.low}-${d.co2e.high}`], ["note", "Demo society, simulated units. Format to be matched to the CPCB portal (Q-05)."]);
    return new Response(rows.map((r) => r.map(cell).join(",")).join("\n"), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="compliance-${society}.csv"` } });
  } catch (e) { return errorResponse(e); }
}
