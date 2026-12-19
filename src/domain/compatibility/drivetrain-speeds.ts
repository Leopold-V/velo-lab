import type { RuleResult } from "./types";

/** Every reason code this rule can return (explanations must cover each one). */
export const DRIVETRAIN_SPEEDS_CODES = [
  "speeds-match",
  "speeds-mismatch",
  "speeds-unknown",
] as const;
export type DrivetrainSpeedsCode = (typeof DRIVETRAIN_SPEEDS_CODES)[number];

/** SPEC §9 "Drivetrain speeds": two drivetrain parts must share the same number of speeds. */
export function checkDrivetrainSpeeds(
  speeds: number | undefined,
  otherSpeeds: number | undefined,
): RuleResult<DrivetrainSpeedsCode> {
  if (speeds === undefined || otherSpeeds === undefined) {
    return { status: "unknown", code: "speeds-unknown" };
  }
  return speeds === otherSpeeds
    ? { status: "ok", code: "speeds-match" }
    : { status: "incompatible", code: "speeds-mismatch" };
}
