import type { TiresSpecs, WheelsetSpecs } from "@/domain/schemas";
import type { RuleResult } from "./types";

type TireInput = Pick<TiresSpecs, "widthMm" | "tubelessReady">;
type RimInput = Pick<WheelsetSpecs, "recommendedTireWidthMm" | "hookless">;

/** Every reason code this rule can return (explanations must cover each one). */
export const TIRE_RIM_CODES = [
  "tire-rim-ok",
  "hookless-needs-tubeless-tire",
  "tire-too-narrow-for-hookless-rim",
  "tire-narrower-than-recommended",
  "tire-wider-than-recommended",
  "tire-rim-unknown",
  "tire-tubeless-unknown",
  "rim-hookless-unknown",
  "tire-rim-range-unknown",
] as const;
export type TireRimCode = (typeof TIRE_RIM_CODES)[number];

/**
 * SPEC §9 "Tire ↔ rim":
 * - hookless rim + tire not tubeless-ready → incompatible;
 * - hookless rim + tire narrower than the rim's minimum → incompatible (safety);
 * - otherwise, tire outside the recommended range → warning;
 * - anything needed for the decision missing → unknown.
 * Checked in that order so a definite problem is never hidden behind missing data.
 */
export function checkTireRim(
  tire: TireInput | undefined,
  rim: RimInput | undefined,
): RuleResult<TireRimCode> {
  if (tire === undefined || rim === undefined) {
    return { status: "unknown", code: "tire-rim-unknown" };
  }
  const range = rim.recommendedTireWidthMm;

  if (rim.hookless === true && tire.tubelessReady === false) {
    return { status: "incompatible", code: "hookless-needs-tubeless-tire" };
  }
  if (rim.hookless === true && range !== undefined && tire.widthMm < range.minMm) {
    return { status: "incompatible", code: "tire-too-narrow-for-hookless-rim" };
  }
  if (range !== undefined && tire.widthMm < range.minMm && rim.hookless !== true) {
    return { status: "warning", code: "tire-narrower-than-recommended" };
  }
  if (range !== undefined && tire.widthMm > range.maxMm) {
    return { status: "warning", code: "tire-wider-than-recommended" };
  }

  if (rim.hookless === true && tire.tubelessReady === undefined) {
    return { status: "unknown", code: "tire-tubeless-unknown" };
  }
  if (rim.hookless === undefined && tire.tubelessReady !== true) {
    return { status: "unknown", code: "rim-hookless-unknown" };
  }
  if (range === undefined) {
    return { status: "unknown", code: "tire-rim-range-unknown" };
  }
  return { status: "ok", code: "tire-rim-ok" };
}
