import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { getPassport } from "@/lib/server/repo";
import { BATCH_RE } from "@/lib/server/guard";
import { PrintButton } from "./PrintButton";

export const metadata = { title: "Bag label" };
export default async function Label({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!BATCH_RE.test(code)) notFound();
  const p = await getPassport(code);
  if (!p) notFound();
  const base = process.env.APP_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "https://compostiq.vercel.app";
  const svg = await QRCode.toString(`${base}/p/${code}`, { type: "svg", margin: 1, errorCorrectionLevel: "M" });
  const bags = p.bags.length ? p.bags : [{ code: `${code}-B01`, qty_g: 0, status: "stock" }];
  return (
    <div className="mx-auto max-w-[900px] px-5 py-10">
      <div className="mb-6 flex items-center justify-between print:hidden"><h1 className="font-display text-[36px]">Bag labels · {code}</h1><PrintButton /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        {bags.map((b) => (
          <div key={b.code} className="break-inside-avoid rounded-sm border border-[#d9ccb2] bg-kraft p-5" style={{ breakInside: "avoid" }}>
            <p className="font-mono text-[11px] tracking-[0.08em] text-ink/60">COMPOSTIQ · ORGANIC COMPOST</p>
            <p className="font-display mt-1 text-[38px] leading-none">{b.code}</p>
            <div className="mt-3 flex items-end justify-between gap-3"><div className="font-mono text-[12.5px] leading-5"><p>Grade {p.batch.grade ?? "–"} · {(b.qty_g / 1000).toFixed(2)} kg</p><p>Harvested {p.batch.harvested_at ? new Date(p.batch.harvested_at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" }) : "–"}</p><p className="mt-1 text-ink/65">Scan to verify the full history.</p>{p.batch.sim && <p className="mt-1 font-semibold">SIMULATED BATCH · DEMO</p>}</div><div className="size-24 bg-white p-1" dangerouslySetInnerHTML={{ __html: svg.replace("<svg", '<svg width="100%" height="100%"') }} /></div>
          </div>))}
      </div>
    </div>
  );
}
