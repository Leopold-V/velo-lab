import { z } from "zod";

import { jpegDataUrlSchema } from "./garage-storage";
import { identificationSchema } from "./identification";

/**
 * Wire contract of POST /api/identify (SPEC §8.1, §13). The client sends one whole-bike photo,
 * already resized (max 1600 px) and re-encoded as JPEG in the browser, which strips EXIF/GPS.
 * The server never stores or logs the photo. `demo: true` means no Nebius key is configured and
 * the identifications are simulated — the UI must say so, never pass them off as model output.
 */
export const identifyRequestSchema = z.object({
  imageDataUrl: jpegDataUrlSchema,
});
export type IdentifyRequest = z.infer<typeof identifyRequestSchema>;

export const identifyResponseSchema = z.object({
  demo: z.boolean(),
  identifications: z.array(identificationSchema),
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
