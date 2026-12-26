import {
  DEMO_IDENTIFICATIONS,
  DEMO_ROTOR_OBSERVATION,
  demoCloseUpIdentification,
} from "@/domain/demo-identifications";
import type { RotorObservation } from "@/domain/identification";
import {
  decodeJpegDataUrl,
  identifyRequestSchema,
  identifyResponseSchema,
  MAX_IDENTIFY_PAYLOAD_CHARS,
} from "@/domain/identify-api";
import {
  mergeIdentifications,
  type IdentificationGroup,
  type PhotoKind,
  mergeRotorObservations,
} from "@/domain/merge-identifications";
import { createTokenFactoryClient } from "@/lib/ai/client";
import { identifyComponents } from "@/lib/ai/identify";
import { identifyGroupsetBrand } from "@/lib/ai/groupset";
import { DETAIL_CROP_AREAS } from "@/lib/ai/prompts/identify";
import { describeAiError } from "@/lib/ai/describe-error";
import { summarizeIdentifications } from "@/lib/ai/summarize-identifications";
import { matchBike } from "@/domain/bike-matching";
import { getBikeBuilds } from "@/lib/bike-builds";
import { getCatalog } from "@/lib/catalog";
import { getVisionEnvOrNull } from "@/lib/env";
import { identifyRateLimiter } from "@/lib/rate-limit";

/**
 * POST /api/identify (SPEC §6.1, §8.1, §13): up to 6 photos — one whole-bike drive-side
 * shot plus labelled close-ups — resized and EXIF-stripped in the browser. Each photo is
 * identified separately, then merged (most confident reading per slot, positions only from
 * the whole-bike photo, provenance kept). Photos are processed in memory, never stored or
 * logged. Without Nebius credentials the route answers in explicit demo mode (`demo: true`,
 * simulated identifications); it never pretends the real model ran.
 */

const FOCUS_BY_KIND: Record<Exclude<PhotoKind, "whole">, string> = {
  wheels: "the wheels and tires",
  drivetrain: "the drivetrain (cassette, derailleurs, crankset)",
  cockpit: "the cockpit (handlebar, stem, shifters)",
  other: "one or more components",
};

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
  if (contentLength > MAX_IDENTIFY_PAYLOAD_CHARS + 100_000) {
    return Response.json(
      { error: "That photo payload is too large. Photos should be resized to 1280 px." },
      { status: 413 },
    );
  }
  const body: unknown = await request.json().catch(() => null);
  const parsed = identifyRequestSchema.safeParse(body);
  if (!parsed.success) {
    const tooLarge = parsed.error.issues.some((issue) =>
      issue.message.includes("payload too large"),
    );
    return Response.json(
      {
        error: tooLarge
          ? "That photo payload is too large. Photos should be resized to 1280 px."
          : "Expected 1 to 6 JPEG photos (photos: [{imageDataUrl, kind}]), resized in the browser.",
      },
      { status: tooLarge ? 413 : 400 },
    );
  }
  const { photos } = parsed.data;
  const decoded = photos.map((photo) => ({
    ...photo,
    bytes: decodeJpegDataUrl(photo.imageDataUrl),
    // Close-ups are already detailed: crops only help on the whole-bike photo.
    details: (photo.kind === "whole" ? (photo.detailDataUrls ?? []) : []).map(decodeJpegDataUrl),
  }));
  if (decoded.some((photo) => !photo.bytes || photo.details.includes(null))) {
    return Response.json({ error: "A photo could not be read as JPEG." }, { status: 400 });
  }

  const visionEnv = getVisionEnvOrNull();
  if (!visionEnv) {
    const groups: IdentificationGroup[] = photos.map((photo, photoIndex) => ({
      kind: photo.kind,
      photoIndex,
      identifications:
        photo.kind === "whole"
          ? DEMO_IDENTIFICATIONS
          : photo.targetSlot
            ? demoCloseUpIdentification(photo.targetSlot)
            : [],
    }));
    return Response.json(
      identifyResponseSchema.parse({
        demo: true,
        identifications: mergeIdentifications(groups),
        rotorMount: photos.some((photo) => photo.kind === "whole")
          ? DEMO_ROTOR_OBSERVATION
          : undefined,
      }),
    );
  }

  try {
    const client = createTokenFactoryClient(visionEnv);
    // Asked alongside the main identification, so it adds no waiting time.
    const drivetrain = decoded.find((photo) => photo.kind === "whole")?.details[
      DETAIL_CROP_AREAS.indexOf("bottom left")
    ];
    const groupsetQuestion = drivetrain
      ? identifyGroupsetBrand(client, visionEnv.NEBIUS_VISION_MODEL, {
          data: drivetrain,
          mimeType: "image/jpeg",
        })
      : Promise.resolve(null);
    const groups: IdentificationGroup[] = [];
    const rotorObservations: (RotorObservation | undefined)[] = [];
    const markings: string[] = [];
    for (const [photoIndex, photo] of decoded.entries()) {
      // bytes checked non-null above; the guard keeps TypeScript honest without assertions.
      if (!photo.bytes) continue;
      const result = await identifyComponents(
        {
          wholeBike: { data: photo.bytes, mimeType: "image/jpeg" },
          details: photo.details
            .filter((bytes) => bytes !== null)
            .map((data) => ({ data, mimeType: "image/jpeg" as const })),
          closeUps: [],
        },
        {
          model: visionEnv.NEBIUS_VISION_MODEL,
          client,
          closeUpFocus:
            photo.kind === "whole"
              ? undefined
              : photo.targetSlot
                ? `the ${photo.targetSlot}`
                : FOCUS_BY_KIND[photo.kind],
        },
      );
      // Token usage only; never photo content (SPEC §8.3).
      console.info(
        `identify: kind=${photo.kind} details=${photo.details.length} model=${result.model} attempts=${result.attempts} latencyMs=${result.latencyMs} tokens=${result.usage.totalTokens} ok=${result.ok}`,
      );
      // What the model answered, per part (brand, model, confidence): no photo content (SPEC §8.3).
      if (result.ok)
        console.info(`identify: answer ${summarizeIdentifications(result.identifications)}`);
      if (!result.ok) {
        console.warn(
          `identify: invalid model answer kind=${photo.kind} error=${result.error.slice(0, 300)}`,
        );
        return Response.json(
          { error: "The vision model could not read a photo. Try a clearer drive-side shot." },
          { status: 502 },
        );
      }
      groups.push({ kind: photo.kind, photoIndex, identifications: result.identifications });
      rotorObservations.push(result.rotorMount);
      markings.push(...result.markings);
    }
    const identifications = mergeIdentifications(groups);
    const groupsetBrand = await groupsetQuestion;
    // Ids from our own list only: the markings themselves are photo content and stay out of the logs.
    const bikes = matchBike(
      { markings, identifications, groupsetBrand },
      getBikeBuilds(),
      getCatalog(),
    );
    console.info(
      `identify: groupset=${groupsetBrand ?? "unsettled"} bike ${bikes.status} ${bikes.candidates.map(({ build }) => build.id).join(",")}`,
    );
    return Response.json(
      identifyResponseSchema.parse({
        demo: false,
        identifications,
        rotorMount: mergeRotorObservations(rotorObservations),
        markings,
        groupsetBrand,
      }),
    );
  } catch (error) {
    // Error class, HTTP status and provider message only: never the request body (SPEC §8.3).
    console.error(`identify: Token Factory call failed: ${describeAiError(error)}`);
    return Response.json(
      { error: "Identification is unavailable right now. Your photos were not stored." },
      { status: 502 },
    );
  }
}
