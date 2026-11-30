"use client";

import { getOrCreateAnonymousId, newSessionId } from "./ids";
import { IntervalRecorder, type Interval } from "./intervals";

type EventKind =
  | "play"
  | "pause"
  | "seek"
  | "ended"
  | "visibility_hidden"
  | "beforeunload";

type TrackedEvent = { kind: EventKind; at: number };

type FlushPayload = {
  session_id: string;
  intervals: Interval[];
  events: TrackedEvent[];
  duration?: number;
};

const FLUSH_INTERVAL_MS = 10_000;

export function initTracking(
  video: HTMLVideoElement,
  opts: { viewerName: string }
): () => void {
  const anonymousId = getOrCreateAnonymousId();
  const sessionId = newSessionId();
  const recorder = new IntervalRecorder();
  const intervalBuffer: Interval[] = [];
  const eventBuffer: TrackedEvent[] = [];

  void postVisit(anonymousId, sessionId, opts.viewerName);

  const isPlaying = () => !video.paused && !video.ended;

  function takePayload(): FlushPayload {
    const payload: FlushPayload = {
      session_id: sessionId,
      intervals: intervalBuffer.splice(0, intervalBuffer.length),
      events: eventBuffer.splice(0, eventBuffer.length),
    };
    // NaN/Infinity (metadata not loaded, live stream) must never be sent.
    if (Number.isFinite(video.duration) && video.duration > 0) {
      payload.duration = round(video.duration);
    }
    return payload;
  }

  const onPlay = () => {
    recorder.open(video.currentTime);
    eventBuffer.push({ kind: "play", at: round(video.currentTime) });
  };
  const onPause = () => {
    closeAndPush();
    eventBuffer.push({ kind: "pause", at: round(video.currentTime) });
  };
  const onTimeUpdate = () => {
    if (!video.seeking) recorder.note(video.currentTime);
  };
  const onSeeking = () => {
    // currentTime is already the seek target here; close where the viewer actually was.
    const interval = recorder.closeAtLastKnown();
    if (interval) intervalBuffer.push(interval);
  };
  const onSeeked = () => {
    eventBuffer.push({ kind: "seek", at: round(video.currentTime) });
    if (!video.paused && !video.ended) {
      recorder.open(video.currentTime);
    }
  };
  const onEnded = () => {
    closeAndPush();
    eventBuffer.push({ kind: "ended", at: round(video.currentTime) });
    void flush({ keepalive: false });
  };
  const onVisibilityChange = () => {
    if (document.visibilityState === "hidden") {
      closeAndPush();
      eventBuffer.push({
        kind: "visibility_hidden",
        at: round(video.currentTime),
      });
      flushBeacon();
      // Desktop browsers keep playing in background tabs: keep counting.
      if (isPlaying()) recorder.open(video.currentTime);
    } else if (isPlaying() && !recorder.isActive()) {
      recorder.open(video.currentTime);
    }
  };
  const onBeforeUnload = () => {
    closeAndPush();
    eventBuffer.push({ kind: "beforeunload", at: round(video.currentTime) });
    flushBeacon();
  };

  function closeAndPush() {
    const interval = recorder.close(video.currentTime);
    if (interval) intervalBuffer.push(interval);
  }

  async function flush(opts: { keepalive: boolean }) {
    if (intervalBuffer.length === 0 && eventBuffer.length === 0) return;
    const payload = takePayload();
    try {
      await fetch("/api/track/event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        keepalive: opts.keepalive,
      });
    } catch {
      // restore buffers so the next flush can retry
      intervalBuffer.unshift(...payload.intervals);
      eventBuffer.unshift(...payload.events);
    }
  }

  function flushBeacon() {
    if (intervalBuffer.length === 0 && eventBuffer.length === 0) return;
    const payload = takePayload();
    const blob = new Blob([JSON.stringify(payload)], {
      type: "application/json",
    });
    const ok =
      typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function"
        ? navigator.sendBeacon("/api/track/event", blob)
        : false;
    if (!ok) {
      void flush({ keepalive: true });
    }
  }

  video.addEventListener("play", onPlay);
  video.addEventListener("pause", onPause);
  video.addEventListener("timeupdate", onTimeUpdate);
  video.addEventListener("seeking", onSeeking);
  video.addEventListener("seeked", onSeeked);
  video.addEventListener("ended", onEnded);
  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("beforeunload", onBeforeUnload);

  // autoPlay can start playback before these listeners were attached.
  if (isPlaying()) onPlay();

  const intervalId = window.setInterval(() => {
    if (recorder.isActive()) {
      const snapshot = recorder.close(video.currentTime);
      if (snapshot) intervalBuffer.push(snapshot);
      recorder.open(video.currentTime);
    } else if (isPlaying()) {
      recorder.open(video.currentTime);
    }
    void flush({ keepalive: false });
  }, FLUSH_INTERVAL_MS);

  return () => {
    video.removeEventListener("play", onPlay);
    video.removeEventListener("pause", onPause);
    video.removeEventListener("timeupdate", onTimeUpdate);
    video.removeEventListener("seeking", onSeeking);
    video.removeEventListener("seeked", onSeeked);
    video.removeEventListener("ended", onEnded);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    window.removeEventListener("beforeunload", onBeforeUnload);
    window.clearInterval(intervalId);
    closeAndPush();
    flushBeacon();
  };
}

async function postVisit(anonymousId: string, sessionId: string, viewerName: string) {
  try {
    await fetch("/api/track/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        anonymous_id: anonymousId,
        session_id: sessionId,
        viewer_name: viewerName,
        language: navigator.language,
        screen_w: window.screen?.width ?? null,
        screen_h: window.screen?.height ?? null,
        referrer: document.referrer || null,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    });
  } catch {
    // visit logging is best-effort
  }
}

function round(v: number) {
  return Math.round(v * 100) / 100;
}
