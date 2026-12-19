import { DEMO_IDENTIFICATIONS } from "@/domain/demo-identifications";
import {
  decodeJpegDataUrl,
  identifyRequestSchema,
  identifyResponseSchema,
} from "@/domain/identify-api";
import { createTokenFactoryClient } from "@/lib/ai/client";
import { identifyComponents } from "@/lib/ai/identify";
import { getVisionEnvOrNull } from "@/lib/env";
import { identifyRateLimiter } from "@/lib/rate-limit";

/**
 * POST /api/identify (SPEC §8.1, §13): one whole-bike photo, resized and EXIF-stripped in the
 * browser, returns one identification per visible slot. The photo is processed in memory and
 * never stored or logged. Without Nebius credentials the route answers in explicit demo mode
 * (`demo: true`, simulated identifications) so the onboarding flow can be exercised end to end;
 * it never pretends the real model ran.
 */
export async function POST(request: Request): Promise<Response> {
  const clientKey =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown-client";
  if (!identifyRateLimiter.check(clientKey)) {
    return Response.json(
      { error: "Too many identifications this hour. Try again later." },
      { status: 429 },
    );
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 1_500_000) {
    return Response.json(
      { error: "That photo payload is too large. It should be resized to 1280 px in the browser." },
      { status: 413 },
    );
  }
  const body: unknown = await request.json().catch(() => null);
  const parsed = identifyRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Expected a JPEG photo (imageDataUrl), resized in the browser." },
      { status: 400 },
    );
  }
  const bytes = decodeJpegDataUrl(parsed.data.imageDataUrl);
  if (!bytes) {
    return Response.json({ error: "That photo could not be read as JPEG." }, { status: 400 });
  }

  const visionEnv = getVisionEnvOrNull();
  if (!visionEnv) {
    return Response.json(
      identifyResponseSchema.parse({ demo: true, identifications: DEMO_IDENTIFICATIONS }),
    );
  }

  try {
    const result = await identifyComponents(
      { wholeBike: { data: bytes, mimeType: "image/jpeg" }, closeUps: [] },
      {
        model: visionEnv.NEBIUS_VISION_MODEL,
        client: createTokenFactoryClient(visionEnv),
      },
    );
    // Token usage only; never photo content (SPEC §8.3).
    console.info(
      `identify: model=${result.model} attempts=${result.attempts} latencyMs=${result.latencyMs} tokens=${result.usage.totalTokens} ok=${result.ok}`,
    );
    if (!result.ok) {
      return Response.json(
        { error: "The vision model could not read this photo. Try a clearer drive-side shot." },
        { status: 502 },
      );
    }
    return Response.json(
      identifyResponseSchema.parse({ demo: false, identifications: result.identifications }),
    );
  } catch {
    return Response.json(
      { error: "Identification is unavailable right now. Your photo was not stored." },
      { status: 502 },
    );
  }
}
