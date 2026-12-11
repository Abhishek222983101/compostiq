import type { Metadata } from "next";
import { PageHeader, Section, CodeBlock, ProofChip } from "@/components/kit";

export const metadata: Metadata = { title: "Docs" };
const APP = process.env.NEXT_PUBLIC_APP_URL ?? "https://compostiq.vercel.app";
const GH = "https://github.com/Abhishek222983101/compostiq";
export default function Docs() {
  const ep = [["POST", "/api/device/ingest", "Signed readings from a unit. 200, 401 (bad signature or stale), 409 (replay or gap, with expected_seq), 413, 429."], ["GET", "/api/p/{batch}", "Public passport: the full hash chain and the story."], ["GET", "/api/data/fleet", "Every unit, its phase, latest reading and open faults."], ["GET", "/api/data/batch/{batch}", "State, estimate, recommendation, chart series, events."], ["GET", "/api/data/unit/{unit}", "Last 24 h, alerts and commands."], ["POST", "/api/units/{unit}/commands", "Operator: spray 50 to 1500 ml or stir 5 to 180 s. Checked here and again by the unit."], ["POST", "/api/corrections", "Approve the current moisture recommendation."], ["POST", "/api/batches/{batch}/inspect", "Checklist, germination, optional photo."], ["GET", "/api/compliance/{society}?format=csv", "Society admin: weighed records."]];
  return (
    <>
      <PageHeader eyebrow="Docs" title="API, passport format and roles.">Everything is plain JSON over HTTPS. The passport can be fetched and verified without an account.</PageHeader>
      <Section>
        <h2 className="font-display text-[36px]">Endpoints</h2>
        <div className="mt-5 overflow-x-auto rounded-lg border border-hairline bg-surface"><table className="w-full min-w-[640px] text-left text-[14.5px]"><tbody className="divide-y divide-hairline">{ep.map(([m, p, d]) => <tr key={p}><td className="px-4 py-3 font-mono text-[12.5px] font-semibold">{m}</td><td className="font-mono text-[13.5px]">{p}</td><td className="px-4 text-muted-foreground">{d}</td></tr>)}</tbody></table></div>
        <h2 className="font-display mt-12 text-[36px]">Sign a reading</h2>
        <div className="mt-5"><CodeBlock title="node" code={`# tools/sign-sample.mjs does this for you\nsig = "v1=" + HMAC_SHA256(secret, unit + "." + ts + "." + sha256(body))\ncurl -X POST ${APP}/api/device/ingest -H "x-ciq-unit: PWI-A" -H "x-ciq-timestamp: $ts" -H "x-ciq-signature: $sig" -d "$body"`} /></div>
        <h2 className="font-display mt-12 text-[36px]">Roles</h2>
        <ul className="mt-5 grid gap-3 md:grid-cols-2">{[["Operator", "Own society: approve sprays and stirs, log intake, inspect, move stages."], ["Society admin", "Own society: everything above plus package, list, fulfil, compliance pack."], ["Buyer", "Browse listings, verify passports, place orders."], ["Platform admin", "Every society, the fleet console, the ingest quarantine."]].map(([r, d]) => <li key={r} className="rounded-lg border border-hairline bg-surface p-5"><p className="font-display text-[26px] leading-none">{r}</p><p className="mt-2 text-[15px] leading-6 text-muted-foreground">{d}</p></li>)}</ul>
        <p className="mt-8 flex flex-wrap gap-2"><ProofChip href={GH} label="Source on GitHub" /><ProofChip href={`${GH}/blob/main/docs/03-SYSTEM/PROTOTYPE-ARCHITECTURE.md`} label="Prototype architecture" /><ProofChip href="/model" label="Model card" /></p>
      </Section>
    </>
  );
}
