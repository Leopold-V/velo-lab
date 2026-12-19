import type { CompatibilityResult } from "./types";

/** SPEC §9 "Drivetrain speeds": two drivetrain parts must share the same number of speeds. */
export function checkDrivetrainSpeeds(
  speeds: number | undefined,
  otherSpeeds: number | undefined,
): CompatibilityResult {
  if (speeds === undefined || otherSpeeds === undefined) {
    return { status: "unknown", code: "speeds-unknown" };
  }
  return speeds === otherSpeeds
    ? { status: "ok", code: "speeds-match" }
    : { status: "incompatible", code: "speeds-mismatch" };
}
