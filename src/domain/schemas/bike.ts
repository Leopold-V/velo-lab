import { z } from "zod";
import { slotSchema } from "./slot";
import {
  axleStandardSchema,
  brakeTypeSchema,
  millimetresSchema,
  rotorMountSchema,
} from "./standards";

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

/**
 * A slot is matched to a catalog component, entered by hand by the rider (brand + model
 * free text, weight unknown — never invented, excluded from totals), or known to be there
 * but unidentified. Older saved bikes without manual parts still parse.
 */
export const manualPartSchema = z.strictObject({
  manual: z.literal(true),
  brand: z.string().trim().min(1).max(80),
  model: z.string().trim().min(1).max(120),
});
export type ManualPart = z.infer<typeof manualPartSchema>;

/**
 * Set on parts taken from the bike's factory parts list rather than seen on the photo: the rider
 * confirmed the bike, not each part. Swapping or choosing the part by hand clears it.
 */
const factoryFlag = z.literal(true).optional();

export const bikePartSchema = z.union([
  z.strictObject({ componentId: z.string().min(1), factory: factoryFlag }),
  manualPartSchema,
  z.strictObject({
    unknown: z.literal(true),
    label: z.string().min(1).optional(),
    factory: factoryFlag,
  }),
]);

export type BikePart = z.infer<typeof bikePartSchema>;

/** A rider's bike (docs/SPEC.md §7). A slot absent from `parts` is not on the bike. */
export const bikeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  /** Entered by the user; never estimated. */
  frameWeightGrams: z.number().positive().finite().optional(),
  constraints: frameConstraintsSchema,
  /**
   * The disc rotors actually on the bike (rotors have no slot): identified from the photo or set
   * by the rider. Rotors stay on the bike when wheels or calipers are swapped, so the rotor-mount
   * rule compares new hubs with these; without it, the brakes' specified rotors are used.
   */
  rotorMount: rotorMountSchema.optional(),
  parts: z.partialRecord(slotSchema, bikePartSchema),
});

export type Bike = z.infer<typeof bikeSchema>;
