import type { RuleResult } from "./types";

/** Every reason code this rule can return (explanations must cover each one). */
export const TIRE_CLEARANCE_CODES = [
  "tire-clearance-ok",
  "tire-too-wide-for-frame",
  "tire-clearance-unknown",
] as const;
export type TireClearanceCode = (typeof TIRE_CLEARANCE_CODES)[number];

/** SPEC §9 "Tire clearance": nominal tire width ≤ the frame's max tire width. */
export function checkTireClearance(
  tireWidthMm: number | undefined,
  maxTireWidthMm: number | undefined,
): RuleResult<TireClearanceCode> {
  if (tireWidthMm === undefined || maxTireWidthMm === undefined) {
    return { status: "unknown", code: "tire-clearance-unknown" };
  }
  return tireWidthMm <= maxTireWidthMm
    ? { status: "ok", code: "tire-clearance-ok" }
    : { status: "incompatible", code: "tire-too-wide-for-frame" };
}
