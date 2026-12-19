import { z } from "zod";
import { slotSchema } from "@/domain/identification";

/**
 * Ground-truth labels for `npm run eval` (format documented in eval/README.md).
 * File names are plain names inside eval/photos/ (no folders, no "..").
 */
const photoFileSchema = z
  .string()
  .trim()
  .regex(/^[^/\\]+\.(jpe?g|png|webp|avif|tiff?)$/i, {
    message:
      "Must be a photo file name inside eval/photos/ (jpg, png, webp, avif or tiff; convert HEIC to JPEG first)",
  })
  .refine((name) => !name.startsWith("."), "Must not start with a dot");

const nonEmpty = z.string().trim().min(1);

export const slotTruthSchema = z.object({
  brand: nonEmpty,
  /** null or omitted when you know the brand but not the model: excluded from model accuracy. */
  model: nonEmpty.nullable().optional(),
  /** Code printed or engraved on the part, e.g. "CS-R8100". */
  modelCode: nonEmpty.optional(),
  /** Other model names that should count as correct, e.g. ["Ultegra 12-speed"]. */
  alsoAccept: z.array(nonEmpty).optional(),
  speeds: z.number().int().min(1).max(13).optional(),
});
export type SlotTruth = z.infer<typeof slotTruthSchema>;

export const evalCaseSchema = z.object({
  /** Short unique name for the case, e.g. "my-bike-garage". */
  id: z
    .string()
    .regex(/^[a-z0-9][a-z0-9-_]*$/i, "Use letters, digits, '-' or '_' only")
    .max(80),
  wholeBike: photoFileSchema,
  closeUps: z.array(photoFileSchema).max(6).default([]),
  /** Only the slots visible in the photos. */
  truth: z
    .partialRecord(slotSchema, slotTruthSchema)
    .refine((truth) => Object.keys(truth).length > 0, "Label at least one visible slot"),
});
export type EvalCase = z.infer<typeof evalCaseSchema>;

export const evalLabelsSchema = z
  .object({ cases: z.array(evalCaseSchema).min(1, "Add at least one case") })
  .refine(({ cases }) => new Set(cases.map((c) => c.id)).size === cases.length, {
    message: "Case ids must be unique",
    path: ["cases"],
  });
export type EvalLabels = z.infer<typeof evalLabelsSchema>;
