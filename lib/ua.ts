import { UAParser } from "ua-parser-js";

export type ParsedUA = {
  browser: string | null;
  os: string | null;
  deviceType: string;
};

export function parseUA(userAgent: string | null | undefined): ParsedUA {
  if (!userAgent) {
    return { browser: null, os: null, deviceType: "unknown" };
  }
  const result = new UAParser(userAgent).getResult();
  const browser =
    [result.browser.name, result.browser.version].filter(Boolean).join(" ") || null;
  const os = [result.os.name, result.os.version].filter(Boolean).join(" ") || null;
  const deviceType = result.device.type ?? "desktop";
  return { browser, os, deviceType };
}
