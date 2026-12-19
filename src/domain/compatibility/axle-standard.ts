import type { AxleStandard } from "@/domain/schemas";
import type { CompatibilityResult } from "./types";

/** SPEC §9 "Axle standard": the wheel's axle (type and spacing) must match the frame/fork. */
export function checkAxleStandard(
  wheelAxle: AxleStandard | undefined,
  frameAxle: AxleStandard | undefined,
  end: "front" | "rear",
): CompatibilityResult {
  if (wheelAxle === undefined || frameAxle === undefined) {
    return { status: "unknown", code: `${end}-axle-unknown` };
  }
  return wheelAxle === frameAxle
    ? { status: "ok", code: `${end}-axle-match` }
    : { status: "incompatible", code: `${end}-axle-mismatch` };
}
