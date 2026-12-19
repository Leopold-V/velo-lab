import type { ShiftingSystem } from "@/domain/schemas";
import type { CompatibilityResult } from "./types";

/** SPEC §9 "Shifting system": shifters and a derailleur must use the same system/protocol. */
export function checkShiftingSystem(
  shifters: ShiftingSystem | undefined,
  derailleur: ShiftingSystem | undefined,
): CompatibilityResult {
  if (shifters === undefined || derailleur === undefined) {
    return { status: "unknown", code: "shifting-unknown" };
  }
  return shifters === derailleur
    ? { status: "ok", code: "shifting-match" }
    : { status: "incompatible", code: "shifting-mismatch" };
}
