import { z } from "zod";
import { frameConstraintsSchema } from "./bike";
import { slotSchema } from "./slot";
import { sourceSchema } from "./source";
import { rotorMountSchema } from "./standards";

/**
 * A factory part: a catalog component when the source names that exact variant, otherwise just its
 * name. A named part has no weight in the app: nothing is guessed (SPEC §5.1).
 */
export const factoryPartSchema = z.union([
  z.strictObject({ componentId: z.string().min(1) }),
  z.strictObject({ brand: z.string().min(1), model: z.string().min(1) }),
]);
export type FactoryPart = z.infer<typeof factoryPartSchema>;

/** One complete bike as sold: a frame, a model year and its factory parts list (SPEC §7). */
export const bikeBuildSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  brand: z.string().min(1),
  /** What is written on the frame, shared by several versions, e.g. "Ultimate CF SL". */
  family: z.string().min(1),
  name: z.string().min(1),
  year: z.number().int().min(2000).max(2100),
  groupset: z.string().min(1),
  colors: z.array(z.string().min(1)),
  constraints: frameConstraintsSchema,
  rotorMount: rotorMountSchema.optional(),
  parts: z.partialRecord(slotSchema, factoryPartSchema),
  sources: z.array(sourceSchema).min(1),
});
export type BikeBuild = z.infer<typeof bikeBuildSchema>;
