import { describe, expect, it } from "vitest";
import { checkTireClearance } from "./tire-clearance";

describe("checkTireClearance", () => {
  it("is ok when the tire is narrower than or equal to the frame clearance", () => {
    expect(checkTireClearance(28, 32)).toEqual({ status: "ok", code: "tire-clearance-ok" });
    expect(checkTireClearance(32, 32).status).toBe("ok");
  });

  it("is incompatible when the tire is wider than the clearance", () => {
    expect(checkTireClearance(35, 32)).toEqual({
      status: "incompatible",
      code: "tire-too-wide-for-frame",
    });
  });

  it("is unknown when the frame clearance or tire width is missing", () => {
    expect(checkTireClearance(28, undefined)).toEqual({
      status: "unknown",
      code: "tire-clearance-unknown",
    });
    expect(checkTireClearance(undefined, 32).status).toBe("unknown");
  });
});
