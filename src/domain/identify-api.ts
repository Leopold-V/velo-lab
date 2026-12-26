import { z } from "zod";
import { groupsetBrandSchema } from "./groupset-observation";
import { markingsSchema, rotorObservationSchema } from "./identification";

import { jpegDataUrlSchema } from "./garage-storage";
import { MAX_PHOTOS, mergedIdentificationSchema, photoKindSchema } from "./merge-identifications";
import { slotSchema } from "./schemas/slot";

/**
 * Wire contract of POST /api/identify (SPEC §6.1, §8.1, §13). The client sends up to
 * MAX_PHOTOS photos — one whole-bike drive-side shot plus optional labelled close-ups —
 * already resized and re-encoded as JPEG in the browser, which strips EXIF/GPS. Each photo
 * is identified separately and merged server-side (src/domain/merge-identifications).
 * The server never stores or logs photos. `demo: true` means no Nebius key is configured
 * and the identifications are simulated — the UI must say so.
 */

/** Enlarged crops sent with the whole-bike photo: top left, top right, bottom left, bottom right. */
export const DETAIL_CROP_COUNT = 4;

export const identifyPhotoSchema = z.object({
  imageDataUrl: jpegDataUrlSchema,
  kind: photoKindSchema,
  /** Set when the review screen asks for a close-up of one specific part. */
  targetSlot: slotSchema.optional(),
  /**
   * Whole-bike photo only: overlapping crops of the same photo at full resolution, so the model
   * can read small markings. All four or none. Not extra photos: they don't count in MAX_PHOTOS.
   */
  detailDataUrls: z.array(jpegDataUrlSchema).length(DETAIL_CROP_COUNT).optional(),
});
export type IdentifyPhoto = z.infer<typeof identifyPhotoSchema>;

/** Total base64 budget across the batch; the route answers 413 beyond it. */
export const MAX_IDENTIFY_PAYLOAD_CHARS = 4_500_000;

function photoChars(photo: { imageDataUrl: string; detailDataUrls?: string[] }): number {
  return (photo.detailDataUrls ?? []).reduce(
    (total, url) => total + url.length,
    photo.imageDataUrl.length,
  );
}

/** Leaves room for the JSON around the photos: Vercel refuses request bodies over 4.5 MB. */
const DETAIL_BUDGET_CHARS = 4_200_000;

/** Drop the detail crops when the batch would be too heavy: the photos themselves come first. */
export function fitDetailCrops(photos: IdentifyPhoto[]): IdentifyPhoto[] {
  const total = photos.reduce((sum, photo) => sum + photoChars(photo), 0);
  if (total <= DETAIL_BUDGET_CHARS) return photos;
  return photos.map((photo) => ({ ...photo, detailDataUrls: undefined }));
}

export const identifyRequestSchema = z
  .union([
    z.object({ photos: z.array(identifyPhotoSchema).min(1).max(MAX_PHOTOS) }),
    // Legacy single-photo shape, kept so older clients keep working.
    z
      .object({ imageDataUrl: jpegDataUrlSchema })
      .transform((value): { photos: IdentifyPhoto[] } => ({
        photos: [{ imageDataUrl: value.imageDataUrl, kind: "whole" }],
      })),
  ])
  .refine(
    ({ photos }) =>
      photos.reduce((total, photo) => total + photoChars(photo), 0) <= MAX_IDENTIFY_PAYLOAD_CHARS,
    { message: "Photo payload too large" },
  );
export type IdentifyRequest = z.infer<typeof identifyRequestSchema>;

export const identifyResponseSchema = z.object({
  demo: z.boolean(),
  identifications: z.array(mergedIdentificationSchema),
  /** Merged rotor observation over all photos, when the model reported one. */
  rotorMount: rotorObservationSchema.optional(),
  markings: markingsSchema,
  /** SRAM or Shimano, when the drivetrain crop settled it. */
  groupsetBrand: groupsetBrandSchema.nullish(),
});
export type IdentifyResponse = z.infer<typeof identifyResponseSchema>;

/** Decode a validated JPEG data URL to bytes. Returns null on anything unexpected. */
export function decodeJpegDataUrl(dataUrl: string): Uint8Array<ArrayBuffer> | null {
  const prefix = "data:image/jpeg;base64,";
  if (!dataUrl.startsWith(prefix)) return null;
  const base64 = dataUrl.slice(prefix.length);
  try {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    // JPEG start-of-image marker; rejects non-JPEG payloads wearing a JPEG label.
    if (bytes.length < 3 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
    return bytes;
  } catch {
    return null;
  }
}
