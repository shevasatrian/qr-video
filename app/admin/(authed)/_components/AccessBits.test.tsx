import { describe, expect, it } from "vitest";
import { deviceText, displayName, progressOf } from "./AccessBits";

describe("progressOf", () => {
  it("uses the session's own duration", () =>
    expect(progressOf({ max_position_sec: 15, video_duration_sec: 30 }, 60)).toBe(0.5));
  it("falls back to the latest known duration", () =>
    expect(progressOf({ max_position_sec: 15, video_duration_sec: null }, 60)).toBe(0.25));
  it("is null without any duration", () =>
    expect(progressOf({ max_position_sec: 15, video_duration_sec: null }, null)).toBeNull());
  it("caps at 1", () => expect(progressOf({ max_position_sec: 31, video_duration_sec: 30 }, null)).toBe(1));
});

describe("labels", () => {
  it("names a session without a name", () => expect(displayName(null)).toBe("(tanpa nama)"));
  it("joins device parts", () =>
    expect(deviceText({ device_type: "mobile", os: null, browser: "Chrome 140" })).toBe("mobile · Chrome 140"));
  it("shows a dash with no device info", () =>
    expect(deviceText({ device_type: null, os: null, browser: null })).toBe("—"));
});
