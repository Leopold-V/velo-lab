import type { BrakeType } from "@/domain/schemas";
import type { CompatibilityResult } from "./types";

/** SPEC §9 "Brake type": rim vs disc must match (wheelset ↔ frame, brakes ↔ frame, wheelset ↔ brakes). */
export function checkBrakeType(
  brakeType: BrakeType | undefined,
  otherBrakeType: BrakeType | undefined,
): CompatibilityResult {
  if (brakeType === undefined || otherBrakeType === undefined) {
    return { status: "unknown", code: "brake-type-unknown" };
  }
  return brakeType === otherBrakeType
    ? { status: "ok", code: "brake-type-match" }
    : { status: "incompatible", code: "brake-type-mismatch" };
}
