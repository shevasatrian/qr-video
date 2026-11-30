const ANON_KEY = "qrv_anon_id";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365 * 2;

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const target = `${name}=`;
  for (const part of document.cookie.split(";")) {
    const trimmed = part.trim();
    if (trimmed.startsWith(target)) {
      return decodeURIComponent(trimmed.slice(target.length));
    }
  }
  return null;
}

function writeCookie(name: string, value: string) {
  if (typeof document === "undefined") return;
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${COOKIE_MAX_AGE}; Path=/; SameSite=Lax${secure}`;
}

export function isUuid(v: string | null | undefined): v is string {
  return !!v && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
}

export function getOrCreateAnonymousId(): string {
  if (typeof window === "undefined") {
    throw new Error("getOrCreateAnonymousId can only be called in the browser");
  }
  let id: string | null = null;
  try {
    id = window.localStorage.getItem(ANON_KEY);
  } catch {
    // storage might be disabled (private mode); fall through to cookie
  }
  if (!isUuid(id)) {
    id = readCookie(ANON_KEY);
  }
  if (!isUuid(id)) {
    id = crypto.randomUUID();
  }
  try {
    window.localStorage.setItem(ANON_KEY, id);
  } catch {
    // ignore
  }
  writeCookie(ANON_KEY, id);
  return id;
}

export function newSessionId(): string {
  return crypto.randomUUID();
}
