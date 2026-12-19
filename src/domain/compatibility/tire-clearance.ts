import type { CompatibilityResult } from "./types";

/** SPEC §9 "Tire clearance": nominal tire width ≤ the frame's max tire width. */
export function checkTireClearance(
  tireWidthMm: number | undefined,
  maxTireWidthMm: number | undefined,
): CompatibilityResult {
  if (tireWidthMm === undefined || maxTireWidthMm === undefined) {
    return { status: "unknown", code: "tire-clearance-unknown" };
  }
  return tireWidthMm <= maxTireWidthMm
    ? { status: "ok", code: "tire-clearance-ok" }
    : { status: "incompatible", code: "tire-too-wide-for-frame" };
}
