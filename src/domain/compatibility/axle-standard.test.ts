import { describe, expect, it } from "vitest";
import { checkAxleStandard } from "./axle-standard";

describe("checkAxleStandard", () => {
  it("is ok when the wheel axle matches the frame", () => {
    expect(checkAxleStandard("thru-12x142", "thru-12x142", "rear")).toEqual({
      status: "ok",
      code: "rear-axle-match",
    });
  });

  it("is incompatible for QR vs thru-axle or a different spacing", () => {
    expect(checkAxleStandard("qr-100", "thru-12x100", "front")).toEqual({
      status: "incompatible",
      code: "front-axle-mismatch",
    });
    expect(checkAxleStandard("qr-130", "qr-135", "rear").status).toBe("incompatible");
  });

  it("is unknown when the frame or wheel axle is missing", () => {
    expect(checkAxleStandard("thru-12x100", undefined, "front")).toEqual({
      status: "unknown",
      code: "front-axle-unknown",
    });
    expect(checkAxleStandard(undefined, "thru-12x142", "rear").status).toBe("unknown");
  });
});
