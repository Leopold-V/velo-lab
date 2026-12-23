import { z } from "zod";

import { SLOTS, slotSchema } from "@/domain/schemas/slot";
import { rotorMountSchema } from "@/domain/schemas/standards";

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
 * What the photos show about the disc rotors, which have no slot of their own: Center Lock
 * (splined lockring at the hub centre) or 6-bolt (six bolts around the hub). `mount` is null when
 * the rotors can't be seen or there are none (rim brakes). Stored on the bike as `rotorMount`.
 */
export const rotorObservationSchema = z.object({
  mount: rotorMountSchema.nullable(),
  confidence: confidenceSchema,
  evidence: z.string(),
});
export type RotorObservation = z.infer<typeof rotorObservationSchema>;

/**
 * Text read on the bike ("CANYON (down tube)"), used to recognise the frame. Helpful extra: a
 * missing or malformed list never rejects the answer. Sent back to the rider's browser, never logged.
 */
export const markingsSchema = z
  .array(z.string().transform((text) => text.slice(0, 120)))
  .transform((items) => items.slice(0, 40))
  .catch([])
  .default([]);

/**
 * Drop entries for things that have no slot (models like to add "frame"), so one extra entry does
 * not throw away every good one. If nothing would be left, keep the list as it is: the answer is
 * then rejected and the model gets its retry.
 */
function withoutUnknownSlots(items: unknown[]): unknown[] {
  const known = items.filter((item) => {
    const slot =
      typeof item === "object" && item !== null && "slot" in item ? item.slot : undefined;
    return typeof slot !== "string" || SLOTS.some((candidate) => candidate === slot);
  });
  return known.length > 0 ? known : items;
}

/**
 * The model's full response: one identification per visible slot.
 * We ask for `{ "identifications": [...] }` because JSON mode only guarantees a top-level
 * object; a bare array is also accepted and wrapped.
 */
export const identificationResponseSchema = z
  .preprocess(
    (value) => {
      const wrapped: unknown = Array.isArray(value) ? { identifications: value } : value;
      if (typeof wrapped !== "object" || wrapped === null || !("identifications" in wrapped)) {
        return wrapped;
      }
      const { identifications } = wrapped;
      return Array.isArray(identifications)
        ? { ...wrapped, identifications: withoutUnknownSlots(identifications) }
        : wrapped;
    },
    z.object({
      identifications: z.array(identificationSchema),
      rotorMount: rotorObservationSchema.optional(),
      markings: markingsSchema,
    }),
  )
  .refine(
    ({ identifications }) =>
      new Set(identifications.map((item) => item.slot)).size === identifications.length,
    { message: "Each slot must appear at most once", path: ["identifications"] },
  );
export type IdentificationResponse = z.infer<typeof identificationResponseSchema>;
