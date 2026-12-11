export type Guide = { title: string; proves: string; steps: { click: string; see: string }[]; criteria: string[]; proofs: { label: string; href: string }[] };
export const GUIDES: Record<string, Guide> = {};
export function guideFor(path: string): Guide | null {
  const clean = path.split("?")[0].replace(/\/$/, "") || "/";
  if (GUIDES[clean]) return GUIDES[clean];
  const parts = clean.split("/");
  for (let n = parts.length - 1; n > 0; n--) { const k = parts.slice(0, n).join("/") || "/"; if (GUIDES[k + "/*"]) return GUIDES[k + "/*"]; }
  return null;
}
