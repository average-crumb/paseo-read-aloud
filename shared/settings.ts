import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";

/** Speaking speed multipliers offered in Settings > Plugins > Read Aloud. */
export const SPEED_OPTIONS = ["0.75", "1", "1.25", "1.5", "1.75", "2", "2.5", "3"] as const;
export type SpeedOption = (typeof SPEED_OPTIONS)[number];

/**
 * Per-host plugin settings. Shared by every client connected to the host, so the
 * speed chosen on a phone applies to the daemon that synthesizes the speech.
 */
export const readAloudSettings = defineSettings({
  id: "read-aloud",
  scope: "host",
  version: 1,
  schema: z.object({
    speed: z.enum(SPEED_OPTIONS).default("1"),
  }),
});

/** Turns the saved dropdown value into a multiplier; falls back to 1 when unusable. */
export function speedMultiplier(value: string | undefined): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0.25 && parsed <= 4 ? parsed : 1;
}
