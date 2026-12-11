"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { verifyChain, type StoredEvent, type VerifyResult } from "@ciq/engine";
import { CornerFrame } from "@/components/ui/CornerFrame";
import { CodeBlock } from "@/components/kit";
import { Seal } from "@/components/passport/PassportView";

export function VerifyBox() {
  const sp = useSearchParams(); const router = useRouter();
  const [text, setText] = useState(sp.get("code") ?? "");
  const [res, setRes] = useState<{ r: VerifyResult; n: number; code?: string } | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function go(input = text) {
    setErr(""); setRes(null); setBusy(true);
    try {
      const t = input.trim();
      if (/^[A-Z]{3}-[A-Z]-\d{4}$/.test(t)) { router.replace(`/verify?code=${t}`); const r = await fetch(`/api/p/${t}`); if (!r.ok) throw new Error("No batch with that code."); const j = (await r.json()) as { chain: StoredEvent[] }; setRes({ r: await verifyChain(j.chain), n: j.chain.length, code: t }); }
      else { const j = JSON.parse(t) as { chain?: StoredEvent[] } | StoredEvent[]; const chain = Array.isArray(j) ? j : j.chain; if (!Array.isArray(chain)) throw new Error("Paste a passport JSON with a chain array."); setRes({ r: await verifyChain(chain), n: chain.length }); }
    } catch (e) { setErr(e instanceof Error && e.message.length < 90 ? e.message : "That isn't a batch code or a passport JSON."); } finally { setBusy(false); }
  }
  // One-time: open a passport linked as /verify?code=...
  // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps
  useEffect(() => { const c = sp.get("code"); if (c) { setText(c); void go(c); } }, []);
  return (
    <div className="mx-auto max-w-[860px]">
      <CornerFrame label="passport" className="p-5 md:p-7">
        <div className="relative">
          <label htmlFor="v" className="sr-only">Batch code or passport JSON</label>
          <textarea id="v" value={text} onChange={(e) => setText(e.target.value)} rows={4} spellCheck={false} placeholder="Batch code, e.g. PWI-A-0041, or paste the passport JSON" className="w-full rounded-md border-2 border-ink bg-surface p-4 font-mono text-[15px] outline-none focus-visible:border-brand" />
          <div className="mt-4 flex flex-wrap items-center gap-3"><button onClick={() => go()} disabled={busy || !text.trim()} className="inline-flex h-11 items-center gap-2 rounded-md bg-brand px-5 text-[15px] font-medium text-brand-ink hover:bg-brand-hover disabled:opacity-50"><ShieldCheck className="size-4" aria-hidden />{busy ? "Verifying…" : "Verify"}</button><button onClick={() => { setText("PWI-A-0041"); void go("PWI-A-0041"); }} className="h-11 rounded-md px-3 text-[15px] text-muted-foreground hover:text-ink">Try a sample</button></div>
          {err && <p role="alert" className="mt-4 rounded-md border border-risk/40 bg-risk-soft p-3 text-[14.5px]">{err}</p>}
          {res && <div className="mt-6 flex items-center gap-6" aria-live="polite"><Seal ok={res.r.ok} n={res.n} at={res.r.ok ? undefined : res.r.brokenAt} /><div><p className="font-display text-[34px] leading-none">{res.r.ok ? "Chain intact" : "Chain broken"}</p><p className="mt-2 text-[15px] text-muted-foreground">{res.r.ok ? `${res.n} events, each hashed to the one before it${res.code ? ` for ${res.code}` : ""}.` : `It breaks at event #${res.r.brokenAt}: ${res.r.reason.replaceAll("_", " ")}.`}</p></div></div>}
        </div>
      </CornerFrame>
      <p className="mt-6 text-[14.5px] leading-6 text-muted-foreground">The same check runs from a terminal: <code className="font-mono text-[13px]">node tools/verify.mjs PWI-A-0041</code>. The verifier shares code with the server&apos;s signer, in <code className="font-mono text-[13px]">packages/engine/src/chain.ts</code>, and is tested for byte-identical output.</p>
      <div className="mt-4"><CodeBlock title="what is hashed" code={'hash_n = SHA-256( hash_(n-1) + "\\n" + canonical({ batch, seq, ts, type, actor, payload }) )\ncanonical = JSON with sorted keys, no whitespace'} /></div>
    </div>
  );
}
