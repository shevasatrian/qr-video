import { describe, expect, it } from "vitest";
import { EventBody, VisitBody } from "./schemas";

const base = { anonymous_id: crypto.randomUUID(), session_id: crypto.randomUUID() };
const ev = { session_id: crypto.randomUUID(), intervals: [], events: [] };

describe("VisitBody", () => {
  it("normalizes the viewer name", () => {
    expect(VisitBody.safeParse({ ...base, viewer_name: "  Budi  S " }).data?.viewer_name).toBe("Budi S");
  });
  it("rejects a blank name", () => {
    expect(VisitBody.safeParse({ ...base, viewer_name: " " }).success).toBe(false);
  });
  it("requires a name", () => {
    expect(VisitBody.safeParse(base).success).toBe(false);
  });
});

describe("EventBody", () => {
  it("accepts a duration", () => expect(EventBody.safeParse({ ...ev, duration: 30.02 }).success).toBe(true));
  it("duration is optional", () => expect(EventBody.safeParse(ev).success).toBe(true));
  it("accepts null duration (NaN serializes to null)", () =>
    expect(EventBody.safeParse({ ...ev, duration: null }).success).toBe(true));
  it("rejects zero duration", () => expect(EventBody.safeParse({ ...ev, duration: 0 }).success).toBe(false));
  it("rejects absurd duration", () => expect(EventBody.safeParse({ ...ev, duration: 40000 }).success).toBe(false));
});
