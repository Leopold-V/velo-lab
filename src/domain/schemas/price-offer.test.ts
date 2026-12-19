import { describe, expect, it } from "vitest";
import { priceOfferSchema } from "@/domain/schemas";

const offer = {
  componentId: "testbrand-cassette-12-11-30",
  retailer: "Example Shop",
  priceEur: 199.99,
  url: "https://example.com/offer",
  retrievedAt: "2026-12-19",
};

describe("priceOfferSchema", () => {
  it("accepts a valid offer, with or without shipping", () => {
    expect(priceOfferSchema.safeParse(offer).success).toBe(true);
    expect(priceOfferSchema.safeParse({ ...offer, shippingEur: 0 }).success).toBe(true);
  });

  it("rejects a non-positive price, negative shipping and a non-http URL", () => {
    expect(priceOfferSchema.safeParse({ ...offer, priceEur: 0 }).success).toBe(false);
    expect(priceOfferSchema.safeParse({ ...offer, shippingEur: -1 }).success).toBe(false);
    expect(priceOfferSchema.safeParse({ ...offer, url: "javascript:alert(1)" }).success).toBe(
      false,
    );
  });
});
