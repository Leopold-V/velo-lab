import { describe, expect, it } from "vitest";
import { checkCassetteCapacity } from "./cassette-capacity";

describe("checkCassetteCapacity", () => {
  it("is ok when the largest cog is within the derailleur's max cog (bound included)", () => {
    expect(checkCassetteCapacity(30, 34)).toEqual({
      status: "ok",
      code: "cassette-capacity-ok",
    });
    expect(checkCassetteCapacity(34, 34).status).toBe("ok");
  });

  it("is incompatible when the largest cog exceeds the max cog", () => {
    expect(checkCassetteCapacity(36, 34)).toEqual({
      status: "incompatible",
      code: "cassette-exceeds-derailleur-capacity",
    });
  });

  it("is unknown when a value is missing", () => {
    expect(checkCassetteCapacity(30, undefined)).toEqual({
      status: "unknown",
      code: "cassette-capacity-unknown",
    });
    expect(checkCassetteCapacity(undefined, 34).status).toBe("unknown");
  });
});
