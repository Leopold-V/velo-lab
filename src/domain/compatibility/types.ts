import { z } from "zod";
import { slotSchema } from "@/domain/schemas";

/** Severity order, worst first (docs/SPEC.md §9): incompatible > warning > unknown > ok. */
export const COMPATIBILITY_STATUSES = ["incompatible", "warning", "unknown", "ok"] as const;

export const compatibilityStatusSchema = z.enum(COMPATIBILITY_STATUSES);
export type CompatibilityStatus = z.infer<typeof compatibilityStatusSchema>;

/**
 * Result of one rule. `code` is a stable machine-readable reason (kebab-case) for the UI and the
 * explanation model. `extraParts` are machine-readable part ids, e.g. "freehub-body:sram-xdr".
 */
export const compatibilityResultSchema = z.object({
  status: compatibilityStatusSchema,
  code: z.string().min(1),
  extraParts: z.array(z.string().min(1)).optional(),
});
export type CompatibilityResult = z.infer<typeof compatibilityResultSchema>;

/**
 * A rule's result with its code narrowed to the rule's exported code list, so a rule cannot
 * return a code that is missing from that list (and therefore from the explanations).
 */
export type RuleResult<Code extends string, ExtraPart extends string = never> = Omit<
  CompatibilityResult,
  "code" | "extraParts"
> & { code: Code; extraParts?: ExtraPart[] };

export const RULE_IDS = [
  "drivetrain-speeds",
  "freehub-body",
  "shifting-system",
  "brake-type",
  "rotor-mount",
  "axle-standard",
  "tire-clearance",
  "tire-rim",
  "cassette-capacity",
] as const;
export const ruleIdSchema = z.enum(RULE_IDS);
export type RuleId = z.infer<typeof ruleIdSchema>;

/** A rule result inside a swap check: which rule, and which two parts it compared. */
export const swapRuleResultSchema = compatibilityResultSchema.extend({
  rule: ruleIdSchema,
  slots: z.tuple([slotSchema, z.union([slotSchema, z.literal("frame")])]),
});
export type SwapRuleResult = z.infer<typeof swapRuleResultSchema>;

export const swapCheckSchema = z.object({
  status: compatibilityStatusSchema,
  /** Set only when the swap itself is invalid (no rule ran), e.g. "candidate-slot-mismatch". */
  code: z.string().min(1).optional(),
  results: z.array(swapRuleResultSchema),
  extraParts: z.array(z.string().min(1)),
});
export type SwapCheck = z.infer<typeof swapCheckSchema>;

/** The worst of several statuses; "ok" for an empty list. */
export function worstStatus(statuses: readonly CompatibilityStatus[]): CompatibilityStatus {
  for (const status of COMPATIBILITY_STATUSES) {
    if (statuses.includes(status)) return status;
  }
  return "ok";
}
