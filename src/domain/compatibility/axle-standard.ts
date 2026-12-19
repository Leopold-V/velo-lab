import type { AxleStandard } from "@/domain/schemas";
import type { RuleResult } from "./types";

/** Every reason code this rule can return (explanations must cover each one). */
export const AXLE_STANDARD_CODES = [
  "front-axle-match",
  "front-axle-mismatch",
  "front-axle-unknown",
  "rear-axle-match",
  "rear-axle-mismatch",
  "rear-axle-unknown",
] as const;
export type AxleStandardCode = (typeof AXLE_STANDARD_CODES)[number];

/** SPEC §9 "Axle standard": the wheel's axle (type and spacing) must match the frame/fork. */
export function checkAxleStandard(
  wheelAxle: AxleStandard | undefined,
  frameAxle: AxleStandard | undefined,
  end: "front" | "rear",
): RuleResult<AxleStandardCode> {
  if (wheelAxle === undefined || frameAxle === undefined) {
    return { status: "unknown", code: `${end}-axle-unknown` };
  }
  return wheelAxle === frameAxle
    ? { status: "ok", code: `${end}-axle-match` }
    : { status: "incompatible", code: `${end}-axle-mismatch` };
}
