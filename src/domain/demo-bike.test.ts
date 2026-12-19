import { describe, expect, it } from "vitest";
import { resolvePart } from "@/domain/bike-parts";
import { bikeSchema } from "@/domain/schemas";
import { getCatalog } from "@/lib/catalog";
import { DEMO_BIKE } from "./demo-bike";

describe("DEMO_BIKE", () => {
  it("is a valid bike whose catalog parts all exist", () => {
    expect(bikeSchema.safeParse(DEMO_BIKE).success).toBe(true);
    for (const [slot, part] of Object.entries(DEMO_BIKE.parts)) {
      if (part && "componentId" in part) {
        expect(getCatalog().some((c) => c.id === part.componentId && c.slot === slot)).toBe(true);
      }
    }
  });

  it("shows its brakes as included in the SRAM HRD shift-brake system", () => {
    expect(resolvePart(DEMO_BIKE, getCatalog(), "brakes").kind).toBe("included");
  });
});
