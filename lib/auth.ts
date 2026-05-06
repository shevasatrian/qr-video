export const ADMIN_COOKIE = "qrv_admin_session";
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 7;

function getSecret(): string {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (!s) throw new Error("ADMIN_SESSION_SECRET is not set");
  return s;
}

function bytesToBase64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64urlToBytes(s: string): Uint8Array {
  const padded =
    s.replace(/-/g, "+").replace(/_/g, "/") +
    "=".repeat((4 - (s.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function hmacBase64Url(payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payload)
  );
  return bytesToBase64url(new Uint8Array(sig));
}

export async function signSession(): Promise<string> {
  const ts = Date.now().toString();
  const payload = bytesToBase64url(new TextEncoder().encode(ts));
  return `${payload}.${await hmacBase64Url(payload)}`;
}

export async function verifySession(
  token: string | undefined | null
): Promise<boolean> {
  if (!token || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expected = await hmacBase64Url(payload);
  if (!constantTimeEquals(sig, expected)) return false;
  let tsMs: number;
  try {
    tsMs = Number(new TextDecoder().decode(base64urlToBytes(payload)));
  } catch {
    return false;
  }
  if (!Number.isFinite(tsMs)) return false;
  const age = (Date.now() - tsMs) / 1000;
  return age >= 0 && age <= SESSION_MAX_AGE_SEC;
}

export function checkAdminPassword(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  return constantTimeEquals(input, expected);
}

export function adminCookieAttributes(): string {
  return `Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MAX_AGE_SEC}; Secure`;
}

export const SESSION_MAX_AGE = SESSION_MAX_AGE_SEC;

function constantTimeEquals(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}
