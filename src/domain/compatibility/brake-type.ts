import type { BrakeType } from "@/domain/schemas";
import type { RuleResult } from "./types";

/** Every reason code this rule can return (explanations must cover each one). */
export const BRAKE_TYPE_CODES = [
  "brake-type-match",
  "brake-type-mismatch",
  "brake-type-unknown",
] as const;
export type BrakeTypeCode = (typeof BRAKE_TYPE_CODES)[number];

/** SPEC §9 "Brake type": rim vs disc must match (wheelset ↔ frame, brakes ↔ frame, wheelset ↔ brakes). */
export function checkBrakeType(
  brakeType: BrakeType | undefined,
  otherBrakeType: BrakeType | undefined,
): RuleResult<BrakeTypeCode> {
  if (brakeType === undefined || otherBrakeType === undefined) {
    return { status: "unknown", code: "brake-type-unknown" };
  }
  return brakeType === otherBrakeType
    ? { status: "ok", code: "brake-type-match" }
    : { status: "incompatible", code: "brake-type-mismatch" };
}
