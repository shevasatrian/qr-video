import { z } from "zod";
import { isValidName, normalizeName } from "./name";

const MAX_VIDEO_SEC = 36000;

export const VisitBody = z.object({
  anonymous_id: z.string().uuid(),
  session_id: z.string().uuid(),
  viewer_name: z.string().max(400).transform(normalizeName).refine(isValidName, "invalid_name"),
  language: z.string().max(32).nullable().optional(),
  screen_w: z.number().int().min(0).max(20000).nullable().optional(),
  screen_h: z.number().int().min(0).max(20000).nullable().optional(),
  referrer: z.string().max(2048).nullable().optional(),
  timezone: z.string().max(64).nullable().optional(),
});

const IntervalSchema = z.object({
  start: z.number().min(0).max(MAX_VIDEO_SEC),
  end: z.number().min(0).max(MAX_VIDEO_SEC),
});

export const EVENT_KINDS = [
  "play",
  "pause",
  "seek",
  "ended",
  "visibility_hidden",
  "beforeunload",
] as const;

const EventSchema = z.object({
  kind: z.enum(EVENT_KINDS),
  at: z.number().min(0).max(MAX_VIDEO_SEC),
});

export const EventBody = z.object({
  session_id: z.string().uuid(),
  intervals: z.array(IntervalSchema).max(500).default([]),
  events: z.array(EventSchema).max(500).default([]),
  duration: z.number().gt(0).max(MAX_VIDEO_SEC).nullable().optional(),
});
