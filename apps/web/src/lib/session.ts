/** Signed role cookie. Pure Web Crypto, so it runs in route handlers, middleware and tests. D-15: demo auth, real checks. */
export const ROLES = ["operator", "society_admin", "buyer", "platform_admin"] as const;
export type Role = (typeof ROLES)[number];

export type Session = { role: Role; name: string; society: string | null; uid: string; exp: number };

export const DEMO_USERS: Record<Role, Omit<Session, "exp">> = {
  operator: { role: "operator", name: "Raju Pawar", society: "PWI", uid: "u-operator" },
  society_admin: { role: "society_admin", name: "Sunita Rao", society: "PWI", uid: "u-admin" },
  buyer: { role: "buyer", name: "Meera Kulkarni", society: null, uid: "u-buyer" },
  platform_admin: { role: "platform_admin", name: "Platform admin", society: null, uid: "u-platform" },
};
export const ROLE_LABEL: Record<Role, string> = { operator: "Operator", society_admin: "Society admin", buyer: "Buyer", platform_admin: "Platform admin" };
export const COOKIE = "ciq_session";
export const SESSION_TTL_S = 12 * 3600;

const enc = new TextEncoder();
const b64 = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const key = (secret: string) => crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be set (32+ chars)");
  return s;
}

export async function signSession(s: Omit<Session, "exp">, ttl = SESSION_TTL_S, now = Date.now()): Promise<string> {
  const body = btoa(JSON.stringify({ ...s, exp: Math.floor(now / 1000) + ttl })).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const sig = b64(await crypto.subtle.sign("HMAC", await key(secret()), enc.encode(body)));
  return `${body}.${sig}`;
}

export async function readSession(token: string | undefined | null, now = Date.now()): Promise<Session | null> {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig || token.split(".").length !== 2) return null;
  const expect = b64(await crypto.subtle.sign("HMAC", await key(secret()), enc.encode(body)));
  if (expect.length !== sig.length) return null;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) diff |= expect.charCodeAt(i) ^ sig.charCodeAt(i);
  if (diff !== 0) return null;
  try {
    const j = JSON.parse(atob(body.replace(/-/g, "+").replace(/_/g, "/"))) as Session;
    if (!ROLES.includes(j.role) || typeof j.exp !== "number" || j.exp * 1000 < now) return null;
    return j;
  } catch {
    return null;
  }
}
