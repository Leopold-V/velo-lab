import { z } from "zod";

/**
 * Component slots of a road bike (docs/SPEC.md §7).
 * TODO: import Slot from src/domain/schemas once feat/domain-model is merged.
 */
export const SLOTS = [
  "wheelset",
  "tires",
  "cassette",
  "chain",
  "crankset",
  "rearDerailleur",
  "frontDerailleur",
  "shifters",
  "brakes",
  "handlebar",
  "stem",
  "seatpost",
  "saddle",
  "pedals",
] as const;

export const slotSchema = z.enum(SLOTS);
export type Slot = z.infer<typeof slotSchema>;

export const confidenceSchema = z.enum(["high", "medium", "low"]);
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
