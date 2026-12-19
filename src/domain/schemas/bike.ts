import { z } from "zod";
import { slotSchema } from "./slot";
import { axleStandardSchema, brakeTypeSchema, millimetresSchema } from "./standards";

/**
 * What the frame (and fork) allows. Every field is optional: riders often don't know them, and
 * compatibility rules answer "unknown" when a constraint is missing.
 */
export const frameConstraintsSchema = z.object({
  brakeType: brakeTypeSchema.optional(),
  frontAxle: axleStandardSchema.optional(),
  rearAxle: axleStandardSchema.optional(),
  /** Widest tire (nominal width) the frame and fork clear. */
  maxTireWidthMm: millimetresSchema.optional(),
});

export type FrameConstraints = z.infer<typeof frameConstraintsSchema>;

/** A slot is either matched to a catalog component or known to be there but unidentified. */
export const bikePartSchema = z.union([
  z.strictObject({ componentId: z.string().min(1) }),
  z.strictObject({ unknown: z.literal(true), label: z.string().min(1).optional() }),
]);

export type BikePart = z.infer<typeof bikePartSchema>;

/** A rider's bike (docs/SPEC.md §7). A slot absent from `parts` is not on the bike. */
export const bikeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  /** Entered by the user; never estimated. */
  frameWeightGrams: z.number().positive().finite().optional(),
  constraints: frameConstraintsSchema,
  parts: z.partialRecord(slotSchema, bikePartSchema),
});

export type Bike = z.infer<typeof bikeSchema>;
