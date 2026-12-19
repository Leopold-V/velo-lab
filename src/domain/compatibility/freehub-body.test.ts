import { describe, expect, it } from "vitest";
import { checkFreehubBody } from "./freehub-body";

const wheel = {
  freehubBodies: ["shimano-hg-11", "shimano-hg-l2-12"] as const,
  alternativeFreehubBodies: ["sram-xdr"] as const,
};

describe("checkFreehubBody", () => {
  it("is ok when the freehub accepts the cassette mount", () => {
    expect(checkFreehubBody({ mount: "shimano-hg-l2-12" }, wheel)).toEqual({
      status: "ok",
      code: "freehub-supported",
    });
  });

  it("warns and lists the freehub body when an alternative freehub exists", () => {
    expect(checkFreehubBody({ mount: "sram-xdr" }, wheel)).toEqual({
      status: "warning",
      code: "freehub-swap-needed",
      extraParts: ["freehub-body:sram-xdr"],
    });
  });

  it("is incompatible when no freehub fits", () => {
    expect(checkFreehubBody({ mount: "campagnolo-n3w" }, wheel)).toEqual({
      status: "incompatible",
      code: "freehub-unsupported",
    });
  });

  it("is incompatible when the wheel lists no alternatives", () => {
    expect(
      checkFreehubBody({ mount: "sram-xdr" }, { freehubBodies: ["shimano-hg-11"] }),
    ).toMatchObject({ status: "incompatible" });
  });

  describe("Shimano HG L2 (12-speed-only road body)", () => {
    const hgRoadWheel = { freehubBodies: ["shimano-hg-11"] as const };
    const l2Wheel = { freehubBodies: ["shimano-hg-l2-12"] as const };
    const cassette12s = { mount: "shimano-hg-11", alsoFits: ["shimano-hg-l2-12"] } as const;
    const cassette11s = { mount: "shimano-hg-11" } as const;

    it("fits a current Shimano 12-speed road cassette on an HG L2 wheel", () => {
      expect(checkFreehubBody(cassette12s, l2Wheel)).toEqual({
        status: "ok",
        code: "freehub-supported",
      });
    });

    it("fits a current Shimano 12-speed road cassette on a standard HG road wheel", () => {
      expect(checkFreehubBody(cassette12s, hgRoadWheel).status).toBe("ok");
    });

    it("does not fit an 11-speed cassette on an HG L2 wheel", () => {
      expect(checkFreehubBody(cassette11s, l2Wheel)).toEqual({
        status: "incompatible",
        code: "freehub-unsupported",
      });
    });

    it("prefers a direct fit over swapping the freehub body", () => {
      const wheel = {
        freehubBodies: ["shimano-hg-l2-12"] as const,
        alternativeFreehubBodies: ["shimano-hg-11"] as const,
      };
      expect(checkFreehubBody(cassette12s, wheel).status).toBe("ok");
    });

    it("suggests the alternative body that fits when only an alternative works", () => {
      const wheel = {
        freehubBodies: ["sram-xdr"] as const,
        alternativeFreehubBodies: ["shimano-hg-l2-12"] as const,
      };
      expect(checkFreehubBody(cassette12s, wheel)).toEqual({
        status: "warning",
        code: "freehub-swap-needed",
        extraParts: ["freehub-body:shimano-hg-l2-12"],
      });
    });
  });

  it("is unknown when either side is missing", () => {
    expect(checkFreehubBody(undefined, wheel).status).toBe("unknown");
    expect(checkFreehubBody({ mount: "sram-xdr" }, undefined)).toEqual({
      status: "unknown",
      code: "freehub-unknown",
    });
  });
});
