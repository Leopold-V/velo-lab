import { describe, expect, it } from "vitest";
import { fitDetailCrops, identifyRequestSchema, type IdentifyPhoto } from "./identify-api";

const jpeg = (chars: number) => `data:image/jpeg;base64,${"A".repeat(chars)}`;
const whole = (chars: number, crop: number): IdentifyPhoto => ({
  imageDataUrl: jpeg(chars),
  kind: "whole",
  detailDataUrls: Array.from({ length: 4 }, () => jpeg(crop)),
});

describe("detail crops in the identify request", () => {
  it("accepts four crops and refuses any other number", () => {
    const photo = whole(400, 400);
    expect(identifyRequestSchema.safeParse({ photos: [photo] }).success).toBe(true);
    const three = { ...photo, detailDataUrls: photo.detailDataUrls?.slice(1) };
    expect(identifyRequestSchema.safeParse({ photos: [three] }).success).toBe(false);
  });

  it("keeps crops that fit", () => {
    const photos = [whole(400, 400)];
    expect(fitDetailCrops(photos)).toEqual(photos);
  });

  it("drops the crops, never the photos, when the request would be too heavy", () => {
    const photos = [whole(1_000_000, 1_000_000)];
    const fitted = fitDetailCrops(photos);
    expect(fitted[0]?.detailDataUrls).toBeUndefined();
    expect(fitted[0]?.imageDataUrl).toBe(photos[0]?.imageDataUrl);
  });

  it("counts the crops in the server's size limit", () => {
    const result = identifyRequestSchema.safeParse({ photos: [whole(1_000_000, 1_000_000)] });
    expect(result.success).toBe(false);
  });
});
