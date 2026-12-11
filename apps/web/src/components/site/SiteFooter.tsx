"use client";

/* eslint-disable react-hooks/set-state-in-effect -- reads viewport width and the resolved font once after mount */
import { useEffect, useState } from "react";
import HalftoneWordmarkFooter from "./HalftoneWordmark";
import { Mark } from "./Mark";

export const REPO = "https://github.com/Abhishek222983101/compostiq";
const COLS = [
  { title: "Product", links: [{ href: "/live", label: "Live fleet" }, { href: "/batches", label: "Batches" }, { href: "/market", label: "Market" }, { href: "/impact", label: "Impact" }, { href: "/s/PWI", label: "Society dashboard" }] },
  { title: "Prove it", links: [{ href: "/proofs", label: "Proof wall" }, { href: "/verify", label: "Verify a passport" }, { href: "/drill", label: "Safety drill" }, { href: "/status", label: "Live status" }, { href: "/roadmap", label: "Roadmap" }] },
  { title: "Build", links: [{ href: "/how/unit", label: "The unit and wiring" }, { href: "/how/engine", label: "The engine" }, { href: "/model", label: "Model card" }, { href: "/docs", label: "Docs and API" }, { href: REPO, label: "GitHub repo" }] },
  { title: "Event", links: [{ href: "https://quasar-vppcoe.vercel.app", label: "QUASAR 5.0" }, { href: "/proofs", label: "PS02 Waste Management" }, { href: "/roadmap", label: "Future scope" }, { href: "/login", label: "Try a role" }] },
];

/** Canvas cannot resolve CSS variables, so the real font family is read once after mount. */
export function SiteFooter() {
  const [ff, setFf] = useState<string | null>(null);
  const [h, setH] = useState(700);
  useEffect(() => {
    const size = () => setH(window.innerWidth < 768 ? 900 : Math.round(360 + 0.26 * window.innerWidth));
    size();
    setFf(getComputedStyle(document.body).fontFamily);
    window.addEventListener("resize", size);
    return () => window.removeEventListener("resize", size);
  }, []);
  if (!ff) return <div className="mt-auto" style={{ height: h }} aria-hidden />;
  return (
    <div className="mt-auto" style={{ ["--foreground" as string]: "#09090b" }}>
      <HalftoneWordmarkFooter
        wordmark="compostiq"
        label="CompostIQ"
        meta="Every kilo, proven."
        status={
          <span className="inline-flex items-center gap-2">
            <Mark className="size-4 text-[#C2410C]" />
            Prototype for QUASAR 5.0, PS02 Waste Management. Simulated and demo data are always labelled.
          </span>
        }
        fontFamily={ff}
        monoFamily={ff}
        height={`${h}px`}
        crop={0}
        palette={{ background: "#f4f4f5", ink: "#C2410C", warm: "#7C2D12" }}
        columns={COLS.map((c) => ({ title: c.title, links: c.links.map((l) => ({ label: l.label, href: l.href })) }))}
      />
    </div>
  );
}
