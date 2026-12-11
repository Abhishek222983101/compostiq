import { notFound } from "next/navigation";
import { getSociety } from "@/lib/server/repo";
import { canSeeSociety, getSession } from "@/lib/server/auth";
import { PrintButton } from "../../../p/[code]/label/PrintButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Compliance pack" };
export default async function Compliance({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const s = await getSession();
  if (!/^[A-Z]{3}$/.test(code) || !s || !canSeeSociety(s, code) || s.role === "buyer") notFound();
  const d = await getSociety(code);
  if (!d) notFound();
  const base = process.env.APP_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "https://compostiq.vercel.app";
  return (
    <div className="mx-auto max-w-[900px] px-5 py-10 text-[15px]">
      <div className="mb-6 flex items-center justify-between print:hidden"><h1 className="font-display text-[36px]">Compliance pack</h1><PrintButton /></div>
      <header className="border-b-2 border-ink pb-4"><p className="font-mono text-[12px] tracking-[0.08em]">COMPOSTIQ · WEIGHED RECORDS FOR THE SWM RULES 2026 RETURN</p><h2 className="font-display mt-1 text-[40px] leading-none">{d.society.name}</h2><p className="mt-1 font-mono text-[13px]">{d.society.ward}, {d.society.city} · generated {new Date().toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}</p></header>
      <p className="mt-4 rounded-sm border border-warn/50 bg-warn-soft p-3 text-[14px]">Demo society with simulated units. The layout is our own: the exact CPCB portal return format is still to be matched (open question Q-05). Every row links to a passport anyone can verify.</p>
      <dl className="mt-6 grid grid-cols-3 gap-4 font-mono"><div><dt className="text-[12px] text-ink/60">Wet waste processed</dt><dd className="text-[26px]">{d.processed_kg} kg</dd></div><div><dt className="text-[12px] text-ink/60">Compost produced</dt><dd className="text-[26px]">{d.produced_kg} kg</dd></div><div><dt className="text-[12px] text-ink/60">CO₂e avoided (estimate)</dt><dd className="text-[26px]">{d.co2e.low}–{d.co2e.high} kg</dd></div></dl>
      <p className="mt-2 text-[12.5px] text-ink/60">{d.co2e.method} Constants flagged unverified.</p>
      <table className="mt-6 w-full border-collapse text-left text-[13.5px]"><thead><tr className="border-b border-ink font-mono text-[12px]"><th className="py-2">Batch</th><th>Unit</th><th>Opened</th><th>Harvested</th><th className="text-right">Finished kg</th><th>Grade</th><th>Passport</th></tr></thead><tbody>{d.batches.map((b) => <tr key={b.code} className="border-b border-ink/15"><td className="py-2 font-mono">{b.code}</td><td>{b.code.slice(0, 5)}</td><td>{new Date(b.opened_at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}</td><td>{b.harvested_at ? new Date(b.harvested_at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" }) : "open"}</td><td className="text-right font-mono">{b.final_mass_g ? (b.final_mass_g / 1000).toFixed(1) : "–"}</td><td>{b.grade ?? "–"}</td><td className="font-mono text-[12px]">{base}/p/{b.code}</td></tr>)}</tbody></table>
    </div>
  );
}
