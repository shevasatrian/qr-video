import crypto from "node:crypto";

type Headers = {
  get(name: string): string | null;
};

export type GeoInfo = {
  country: string | null;
  city: string | null;
  ipHash: string | null;
};

export function readGeo(headers: Headers): GeoInfo {
  const country = headers.get("x-vercel-ip-country") || null;
  const cityRaw = headers.get("x-vercel-ip-city");
  const city = cityRaw ? safeDecode(cityRaw) : null;

  const fwd = headers.get("x-forwarded-for");
  const ip = fwd ? fwd.split(",")[0].trim() : null;
  const secret = process.env.ADMIN_SESSION_SECRET || "";
  const ipHash = ip
    ? crypto.createHash("sha256").update(`${ip}|${secret}`).digest("hex")
    : null;

  return { country, city, ipHash };
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
