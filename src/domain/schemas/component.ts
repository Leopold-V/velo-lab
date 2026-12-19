import { z } from "zod";
import { sourceSchema } from "./source";
import {
  axleStandardSchema,
  brakeTypeSchema,
  cassetteMountSchema,
  millimetresSchema,
  rotorMountSchema,
  shiftingSystemSchema,
  speedsSchema,
  widthRangeSchema,
} from "./standards";
import type { Slot } from "./slot";

/**
 * Slot-specific specs (docs/SPEC.md §7 `ComponentSpecs`, §9 rules).
 * Required fields define the part; optional fields may be missing from the source, in which case
 * the compatibility rules answer "unknown" rather than guessing.
 */

const cogSchema = z.number().int().min(9).max(52);

export const wheelsetSpecsSchema = z
  .object({
    brakeType: brakeTypeSchema,
    /** Disc wheelsets only. */
    rotorMount: rotorMountSchema.optional(),
    frontAxle: axleStandardSchema,
    rearAxle: axleStandardSchema,
    /** Cassette mounts the supplied freehub body accepts. */
    freehubBodies: z.array(cassetteMountSchema).min(1),
    /** Mounts available by swapping the freehub body (sold separately → warning + extra part). */
    alternativeFreehubBodies: z.array(cassetteMountSchema).optional(),
    rimInternalWidthMm: millimetresSchema.optional(),
    /** Manufacturer-recommended tire widths for this rim. */
    recommendedTireWidthMm: widthRangeSchema.optional(),
    /** Hookless (straight-side) rim bead: needs tubeless-ready tires. */
    hookless: z.boolean().optional(),
    tubelessReady: z.boolean().optional(),
  })
  .refine((specs) => specs.brakeType === "disc" || specs.rotorMount === undefined, {
    message: "rotorMount only applies to disc-brake wheelsets",
    path: ["rotorMount"],
  });

export const tiresSpecsSchema = z.object({
  /** Nominal (labelled) width. */
  widthMm: millimetresSchema,
  tubelessReady: z.boolean().optional(),
});

export const cassetteSpecsSchema = z
  .object({
    speeds: speedsSchema,
    /** The freehub body the cassette is made for. */
    mount: cassetteMountSchema,
    /**
     * Other freehub bodies the maker says it also fits. E.g. current Shimano 12-speed road
     * cassettes (CS-R9200, CS-R8101, CS-R7101, CS-HG710-12) are made for the HG road body and also
     * fit the 12-speed-only HG L2 body; 11-speed cassettes don't.
     */
    alsoFits: z.array(cassetteMountSchema).optional(),
    smallestCog: cogSchema,
    largestCog: cogSchema,
  })
  .refine((specs) => specs.smallestCog < specs.largestCog, {
    message: "smallestCog must be smaller than largestCog",
    path: ["largestCog"],
  });

export const chainSpecsSchema = z.object({ speeds: speedsSchema });

export const cranksetSpecsSchema = z.object({
  speeds: speedsSchema.optional(),
  chainrings: z.array(z.number().int().positive()).min(1).optional(),
  crankLengthMm: millimetresSchema.optional(),
});

export const rearDerailleurSpecsSchema = z.object({
  speeds: speedsSchema,
  shiftingSystem: shiftingSystemSchema,
  /** Largest rear cog the derailleur officially supports. */
  maxCog: cogSchema.optional(),
});

export const frontDerailleurSpecsSchema = z.object({
  speeds: speedsSchema.optional(),
  shiftingSystem: shiftingSystemSchema,
});

export const brakesSpecsSchema = z
  .object({
    brakeType: brakeTypeSchema,
    /**
     * Disc brakes only: mount of the rotors sold with / specified for this brake set.
     * (Rotors have no slot of their own in §7.)
     */
    rotorMount: rotorMountSchema.optional(),
  })
  .refine((specs) => specs.brakeType === "disc" || specs.rotorMount === undefined, {
    message: "rotorMount only applies to disc brakes",
    path: ["rotorMount"],
  });

export const shiftersSpecsSchema = z.object({
  speeds: speedsSchema,
  shiftingSystem: shiftingSystemSchema,
  /**
   * Present when this entry is a complete shift-brake system: both levers AND both calipers (with
   * hoses), weighed and priced as one, as SRAM sells its HRD "Shift-Brake System". The bike's
   * `brakes` slot is then "included" (src/domain/bike-parts.ts) and brake rules use these specs.
   */
  integratedBrakes: brakesSpecsSchema.optional(),
});

/** Slots with no compatibility rule in the MVP carry no specs yet. */
export const noSpecsSchema = z.object({});

const componentBase = {
  /** Stable slug, e.g. "shimano-cs-r8100-11-30". */
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "id must be a lowercase slug"),
  brand: z.string().min(1),
  model: z.string().min(1),
  modelCode: z.string().min(1).optional(),
  /** Manufacturer claimed weight. */
  weightGrams: z.number().positive().finite(),
  msrpEur: z.number().positive().finite().optional(),
  sources: z.array(sourceSchema).min(1, "a component needs at least one source"),
};

function componentOf<S extends Slot, T extends z.ZodType>(slot: S, specs: T) {
  return z.object({ ...componentBase, slot: z.literal(slot), specs });
}

export const componentSchema = z.discriminatedUnion("slot", [
  componentOf("wheelset", wheelsetSpecsSchema),
  componentOf("tires", tiresSpecsSchema),
  componentOf("cassette", cassetteSpecsSchema),
  componentOf("chain", chainSpecsSchema),
  componentOf("crankset", cranksetSpecsSchema),
  componentOf("rearDerailleur", rearDerailleurSpecsSchema),
  componentOf("frontDerailleur", frontDerailleurSpecsSchema),
  componentOf("shifters", shiftersSpecsSchema),
  componentOf("brakes", brakesSpecsSchema),
  componentOf("handlebar", noSpecsSchema),
  componentOf("stem", noSpecsSchema),
  componentOf("seatpost", noSpecsSchema),
  componentOf("saddle", noSpecsSchema),
  componentOf("pedals", noSpecsSchema),
]);

export type Component = z.infer<typeof componentSchema>;

/** The component type for one slot, e.g. `ComponentOf<"cassette">`. */
export type ComponentOf<S extends Slot> = Extract<Component, { slot: S }>;

/** The specs type for one slot, e.g. `SpecsOf<"wheelset">`. */
export type SpecsOf<S extends Slot> = ComponentOf<S>["specs"];

export type WheelsetSpecs = SpecsOf<"wheelset">;
export type TiresSpecs = SpecsOf<"tires">;
export type CassetteSpecs = SpecsOf<"cassette">;
export type RearDerailleurSpecs = SpecsOf<"rearDerailleur">;
export type BrakesSpecs = SpecsOf<"brakes">;

/** A catalog: every component with unique ids. */
export const catalogSchema = z.array(componentSchema).superRefine((components, ctx) => {
  const seen = new Set<string>();
  for (const [index, component] of components.entries()) {
    if (seen.has(component.id)) {
      ctx.addIssue({
        code: "custom",
        message: `duplicate component id "${component.id}"`,
        path: [index, "id"],
      });
    }
    seen.add(component.id);
  }
});

export type Catalog = readonly Component[];

/** Type guard narrowing a component to one slot. */
export function isComponentOf<S extends Slot>(
  component: Component,
  slot: S,
): component is ComponentOf<S> {
  return component.slot === slot;
}
