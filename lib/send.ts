export type SendResult = "ok" | "retry" | "drop";

/** 5xx (e.g. database paused) is worth retrying; 4xx never will succeed. */
export function classifyStatus(status: number): SendResult {
  if (status >= 200 && status < 300) return "ok";
  if (status >= 500) return "retry";
  return "drop";
}

export async function postJson(
  url: string,
  body: unknown,
  opts: { keepalive: boolean },
  fetchImpl: typeof fetch = fetch
): Promise<SendResult> {
  try {
    const res = await fetchImpl(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      keepalive: opts.keepalive,
    });
    return classifyStatus(res.status);
  } catch {
    return "retry";
  }
}

/**
 * Last-chance send on hide/unload: sendBeacon first; if the browser refuses it,
 * post the same payload with keepalive.
 */
export async function sendFinal(
  url: string,
  body: unknown,
  beacon: ((url: string, data: Blob) => boolean) | null,
  post: (url: string, body: unknown, opts: { keepalive: boolean }) => Promise<SendResult>
): Promise<SendResult> {
  if (beacon) {
    const blob = new Blob([JSON.stringify(body)], { type: "application/json" });
    if (beacon(url, blob)) return "ok";
  }
  return post(url, body, { keepalive: true });
}
