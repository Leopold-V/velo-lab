import type { ShiftingSystem } from "@/domain/schemas";
import type { RuleResult } from "./types";

/** Every reason code this rule can return (explanations must cover each one). */
export const SHIFTING_SYSTEM_CODES = [
  "shifting-match",
  "shifting-mismatch",
  "shifting-unknown",
] as const;
export type ShiftingSystemCode = (typeof SHIFTING_SYSTEM_CODES)[number];

/** SPEC §9 "Shifting system": shifters and a derailleur must use the same system/protocol. */
export function checkShiftingSystem(
  shifters: ShiftingSystem | undefined,
  derailleur: ShiftingSystem | undefined,
): RuleResult<ShiftingSystemCode> {
  if (shifters === undefined || derailleur === undefined) {
    return { status: "unknown", code: "shifting-unknown" };
  }
  return shifters === derailleur
    ? { status: "ok", code: "shifting-match" }
    : { status: "incompatible", code: "shifting-mismatch" };
}
