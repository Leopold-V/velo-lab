import type { CompatibilityResult } from "./types";

/** SPEC §9 "Cassette capacity": the cassette's largest cog ≤ the rear derailleur's max cog. */
export function checkCassetteCapacity(
  largestCog: number | undefined,
  derailleurMaxCog: number | undefined,
): CompatibilityResult {
  if (largestCog === undefined || derailleurMaxCog === undefined) {
    return { status: "unknown", code: "cassette-capacity-unknown" };
  }
  return largestCog <= derailleurMaxCog
    ? { status: "ok", code: "cassette-capacity-ok" }
    : { status: "incompatible", code: "cassette-exceeds-derailleur-capacity" };
}
