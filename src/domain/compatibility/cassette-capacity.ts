import type { RuleResult } from "./types";

/** Every reason code this rule can return (explanations must cover each one). */
export const CASSETTE_CAPACITY_CODES = [
  "cassette-capacity-ok",
  "cassette-exceeds-derailleur-capacity",
  "cassette-capacity-unknown",
] as const;
export type CassetteCapacityCode = (typeof CASSETTE_CAPACITY_CODES)[number];

/** SPEC §9 "Cassette capacity": the cassette's largest cog ≤ the rear derailleur's max cog. */
export function checkCassetteCapacity(
  largestCog: number | undefined,
  derailleurMaxCog: number | undefined,
): RuleResult<CassetteCapacityCode> {
  if (largestCog === undefined || derailleurMaxCog === undefined) {
    return { status: "unknown", code: "cassette-capacity-unknown" };
  }
  return largestCog <= derailleurMaxCog
    ? { status: "ok", code: "cassette-capacity-ok" }
    : { status: "incompatible", code: "cassette-exceeds-derailleur-capacity" };
}
