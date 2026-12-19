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

  it("is unknown when either side is missing", () => {
    expect(checkFreehubBody(undefined, wheel).status).toBe("unknown");
    expect(checkFreehubBody({ mount: "sram-xdr" }, undefined)).toEqual({
      status: "unknown",
      code: "freehub-unknown",
    });
  });
});
