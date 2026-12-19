import { describe, expect, it } from "vitest";
import { checkBrakeType } from "./brake-type";

describe("checkBrakeType", () => {
  it("is ok when brake types match", () => {
    expect(checkBrakeType("disc", "disc")).toEqual({ status: "ok", code: "brake-type-match" });
    expect(checkBrakeType("rim", "rim").status).toBe("ok");
  });

  it("is incompatible for rim vs disc", () => {
    expect(checkBrakeType("rim", "disc")).toEqual({
      status: "incompatible",
      code: "brake-type-mismatch",
    });
  });

  it("is unknown when a brake type is missing", () => {
    expect(checkBrakeType("disc", undefined)).toEqual({
      status: "unknown",
      code: "brake-type-unknown",
    });
    expect(checkBrakeType(undefined, "rim").status).toBe("unknown");
  });
});
