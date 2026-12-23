import { z } from "zod";
import { groupsetBrandSchema } from "./groupset-observation";
import { rotorObservationSchema } from "./identification";

import { partPositionSchema } from "./identification";
import { mergedIdentificationSchema } from "./merge-identifications";
import { slotSchema } from "./schemas/slot";
import { bikeSchema } from "./schemas/bike";

/**
 * Browser-storage shapes (SPEC §7): the saved garage and the pending identification handed
 * from the upload step to the review step. Pure schemas + parse/serialize helpers; the actual
 * localStorage/sessionStorage access lives in src/lib/storage.ts. The photo is a reduced JPEG
 * data URL produced client-side (EXIF stripped by re-encoding); it never leaves the device
 * except as the identification request payload, and is never stored server-side.
 */

export const GARAGE_STORAGE_KEY = "velo-lab:garage:v1";
export const PENDING_IDENTIFICATION_KEY = "velo-lab:pending-identification:v1";

/** ~1.5 MB of base64 text: comfortably inside the ~5 MB localStorage quota with the bike JSON. */
export const MAX_PHOTO_DATA_URL_CHARS = 1_500_000;

export const jpegDataUrlSchema = z
  .string()
  .max(MAX_PHOTO_DATA_URL_CHARS)
  .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/, "Expected a JPEG data URL");

export const savedGarageSchema = z.object({
  version: z.literal(1),
  bike: bikeSchema,
  photoDataUrl: jpegDataUrlSchema.optional(),
  /**
   * Marker centre per slot on the saved photo (fractions 0..1), from identification and
   * rider drag corrections. Optional: garages saved before positions existed still parse
   * and fall back to mockup positions.
   */
  markerPositions: z.partialRecord(slotSchema, partPositionSchema).optional(),
  savedAt: z.iso.datetime(),
});
export type SavedGarage = z.infer<typeof savedGarageSchema>;

export const pendingIdentificationSchema = z.object({
  version: z.literal(1),
  /** True when /api/identify answered in demo mode (no Nebius key): results are simulated. */
  demo: z.boolean(),
  identifications: z.array(mergedIdentificationSchema),
  /** What the photos showed about the disc rotors (merged), if anything. */
  rotorMount: rotorObservationSchema.optional(),
  /** Text read on the bike, to recognise the frame. */
  markings: z.array(z.string()).optional(),
  /** SRAM or Shimano, when the drivetrain crop settled it. */
  groupsetBrand: groupsetBrandSchema.nullish(),
  /** Photos already spent in the onboarding loop (whole + close-ups), for the cap. */
  photoCount: z.number().int().min(0).optional(),
  photoDataUrl: jpegDataUrlSchema.optional(),
});
export type PendingIdentification = z.infer<typeof pendingIdentificationSchema>;

function parseJson<T>(schema: z.ZodType<T>, raw: string | null): T | null {
  if (!raw) return null;
  try {
    const result = schema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function parseSavedGarage(raw: string | null): SavedGarage | null {
  return parseJson(savedGarageSchema, raw);
}

export function parsePendingIdentification(raw: string | null): PendingIdentification | null {
  return parseJson(pendingIdentificationSchema, raw);
}

export function serializeSavedGarage(garage: SavedGarage): string {
  return JSON.stringify(savedGarageSchema.parse(garage));
}

export function serializePendingIdentification(pending: PendingIdentification): string {
  return JSON.stringify(pendingIdentificationSchema.parse(pending));
}
