/**
 * Client-side photo processing (SPEC §6.1, §11): decode in the browser, resize, and re-encode
 * as JPEG via canvas. Re-encoding drops EXIF/GPS metadata before anything is uploaded, and the
 * copy kept for the garage never leaves the device. Nothing here uploads or stores the photo.
 */

export interface ProcessedPhoto {
  /** Max 1600 px long edge, sent to /api/identify. */
  identifyDataUrl: string;
  /** Max 1000 px long edge, kept in localStorage for the garage stage. */
  storageDataUrl: string;
  width: number;
  height: number;
}

export class PhotoError extends Error {}

function isHeic(file: File): boolean {
  return /image\/hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name);
}

async function decode(file: File): Promise<ImageBitmap | HTMLImageElement> {
  // Probe dimensions first so the bitmap can be decoded already reduced to 1280 px instead of
  // materialising a full-resolution phone photo (tab-crash risk on mobile).
  try {
    const probeUrl = URL.createObjectURL(file);
    try {
      const probe = new Image();
      await new Promise<void>((resolve, reject) => {
        probe.onload = () => resolve();
        probe.onerror = () => reject(new Error("probe-failed"));
        probe.src = probeUrl;
      });
      const scale = Math.min(1, 1280 / Math.max(probe.naturalWidth, probe.naturalHeight));
      if (scale < 1) {
        return await createImageBitmap(file, {
          resizeWidth: Math.max(1, Math.round(probe.naturalWidth * scale)),
          resizeHeight: Math.max(1, Math.round(probe.naturalHeight * scale)),
          resizeQuality: "high",
        });
      }
    } finally {
      URL.revokeObjectURL(probeUrl);
    }
  } catch {
    // Resize decode unsupported for this browser/format: fall through.
  }
  try {
    return await createImageBitmap(file);
  } catch {
    // Fall through to the <img> decoder, which handles some formats createImageBitmap rejects.
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new PhotoError("decode-failed"));
      image.src = url;
    });
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function encodeJpeg(
  source: ImageBitmap | HTMLImageElement,
  maxEdge: number,
  quality: number,
): string {
  const sourceWidth = source.width;
  const sourceHeight = source.height;
  const scale = Math.min(1, maxEdge / Math.max(sourceWidth, sourceHeight));
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new PhotoError("canvas-unavailable");
  context.drawImage(source, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", quality);
}

export async function processBikePhoto(file: File): Promise<ProcessedPhoto> {
  if (!file.type.startsWith("image/") && !isHeic(file)) {
    throw new PhotoError(
      "That file is not a photo. Choose a JPEG or PNG of the whole bike, drive side.",
    );
  }
  if (file.size > 25 * 1024 * 1024) {
    throw new PhotoError("That photo is over 25 MB. Export a smaller JPEG copy and try again.");
  }
  let source: ImageBitmap | HTMLImageElement;
  try {
    source = await decode(file);
  } catch {
    throw new PhotoError(
      isHeic(file)
        ? "This browser cannot decode HEIC photos. Export or share the photo as JPEG, then try again."
        : "That photo could not be read. Try a JPEG or PNG of the whole bike, drive side.",
    );
  }
  try {
    return {
      identifyDataUrl: encodeJpeg(source, 1280, 0.8),
      storageDataUrl: encodeJpeg(source, 900, 0.72),
      width: source.width,
      height: source.height,
    };
  } catch {
    throw new PhotoError("That photo could not be prepared. Try a smaller JPEG of the whole bike.");
  } finally {
    if ("close" in source) source.close();
  }
}
