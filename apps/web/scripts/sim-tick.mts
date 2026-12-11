import { tickSim } from "../src/lib/server/sim";
import { verifyChain } from "@ciq/engine";
import { loadChain } from "../src/lib/server/chain-db";
import { sql } from "../src/lib/server/db";
const t0 = Date.now();
console.log(await tickSim(), Date.now() - t0, "ms");
for (const c of ["PWI-A-0042", "PWI-B-0007", "GKP-C-0009"]) { const r = await verifyChain(await loadChain(c)); console.log(c, r.ok ? `ok ${r.count}` : JSON.stringify(r)); }
console.log(await sql()`select reason, count(*)::int n from quarantine group by 1`);
console.log(await sql()`select code, last_seq, status, last_seen_at from units order by code`);
