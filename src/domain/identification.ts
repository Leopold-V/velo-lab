import { z } from "zod";

import { slotSchema } from "@/domain/schemas/slot";

/** Slots come from the shared domain schema (docs/SPEC.md §7). Re-exported for existing importers. */
export { SLOTS, slotSchema, type Slot } from "@/domain/schemas/slot";

export const confidenceSchema = z.enum(["high", "medium", "low"]);

/**
 * Centre of a part on the whole-bike photo, as fractions of image width/height (0..1).
 * Returned by the vision model so markers land on the real parts whatever the framing;
 * the rider can drag markers to correct them. Never a spec: display geometry only.
 */
export const partPositionSchema = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
});
export type PartPosition = z.infer<typeof partPositionSchema>;
export type Confidence = z.infer<typeof confidenceSchema>;

/** Trim strings and turn empty ones into null, so "" never counts as an answer. */
const nullableText = z
  .string()
  .nullable()
  .transform((value) => {
    if (value === null) return null;
    const trimmed = value.trim();
    return trimmed === "" ? null : trimmed;
  });

/** One identification returned by the vision model, for one visible slot (SPEC §8.1). */
export const identificationSchema = z.object({
  slot: slotSchema,
  brand: nullableText,
  model: nullableText,
  /** Text read from markings, if visible (e.g. "CS-R8100"). */
  modelCode: nullableText,
  /** Number of speeds, for drivetrain parts. */
  speeds: z.number().int().min(1).max(13).nullable(),
  confidence: confidenceSchema,
  /** Where the part sits on the whole-bike photo; null/absent when the model cannot locate it. */
  position: partPositionSchema.nullish(),
  /** What was seen, e.g. "'ULTEGRA' text on crank arm". */
  evidence: z.string(),
});
export type Identification = z.infer<typeof identificationSchema>;

/**
 * The model's full response: one identification per visible slot.
 * We ask for `{ "identifications": [...] }` because JSON mode only guarantees a top-level
 * object; a bare array is also accepted and wrapped.
 */
export const identificationResponseSchema = z
  .preprocess(
    (value) => (Array.isArray(value) ? { identifications: value } : value),
    z.object({ identifications: z.array(identificationSchema) }),
  )
  .refine(
    ({ identifications }) =>
      new Set(identifications.map((item) => item.slot)).size === identifications.length,
    { message: "Each slot must appear at most once", path: ["identifications"] },
  );
export type IdentificationResponse = z.infer<typeof identificationResponseSchema>;
