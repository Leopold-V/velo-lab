import { describe, expect, it } from "vitest";
import { getBikeBuilds } from "./bike-builds";
import { getCatalog } from "./catalog";

const catalog = getCatalog();

describe("data/bikes", () => {
  it("has unique ids", () => {
    const ids = getBikeBuilds().map((build) => build.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(getBikeBuilds().map((build) => [build.id, build] as const))(
    "%s only points to catalog parts of the right slot",
    (_, build) => {
      for (const [slot, part] of Object.entries(build.parts)) {
        if (!("componentId" in part)) continue;
        expect(catalog.find((item) => item.id === part.componentId)?.slot, part.componentId).toBe(
          slot,
        );
      }
    },
  );
});
