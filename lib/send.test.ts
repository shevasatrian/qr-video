import { describe, expect, it } from "vitest";
import { classifyStatus, postJson, sendFinal } from "./send";

const res = (status: number) => ({ ok: status >= 200 && status < 300, status }) as Response;

describe("classifyStatus", () => {
  it("2xx is ok", () => expect(classifyStatus(200)).toBe("ok"));
  it("5xx should be retried (e.g. database paused)", () => expect(classifyStatus(500)).toBe("retry"));
  it("4xx is dropped (retrying would never succeed)", () => expect(classifyStatus(400)).toBe("drop"));
});

describe("postJson", () => {
  it("retries on network failure", async () => {
    const failing = (() => Promise.reject(new TypeError("offline"))) as unknown as typeof fetch;
    expect(await postJson("/x", {}, { keepalive: false }, failing)).toBe("retry");
  });
  it("maps the HTTP status", async () => {
    const f = (() => Promise.resolve(res(503))) as unknown as typeof fetch;
    expect(await postJson("/x", {}, { keepalive: false }, f)).toBe("retry");
  });
});

describe("sendFinal", () => {
  it("falls back to fetch with the SAME payload when sendBeacon refuses", async () => {
    const sent: unknown[] = [];
    const post = async (_url: string, body: unknown) => {
      sent.push(body);
      return "ok" as const;
    };
    const payload = { session_id: "s", intervals: [{ start: 0, end: 5 }], events: [] };
    expect(await sendFinal("/x", payload, () => false, post)).toBe("ok");
    expect(sent).toEqual([payload]);
  });
  it("does not call fetch when sendBeacon accepts", async () => {
    let calls = 0;
    const post = async () => {
      calls++;
      return "ok" as const;
    };
    expect(await sendFinal("/x", { a: 1 }, () => true, post)).toBe("ok");
    expect(calls).toBe(0);
  });
});
