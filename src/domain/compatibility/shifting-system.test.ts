import { describe, expect, it } from "vitest";
import { checkShiftingSystem } from "./shifting-system";

describe("checkShiftingSystem", () => {
  it("is ok when shifter and derailleur share a system", () => {
    expect(checkShiftingSystem("sram-axs-12", "sram-axs-12")).toEqual({
      status: "ok",
      code: "shifting-match",
    });
  });

  it("is incompatible across brands or protocols", () => {
    expect(checkShiftingSystem("shimano-di2-12", "sram-axs-12").status).toBe("incompatible");
    expect(checkShiftingSystem("shimano-mech-11", "shimano-di2-11")).toEqual({
      status: "incompatible",
      code: "shifting-mismatch",
    });
  });

  it("is unknown when a system is missing", () => {
    expect(checkShiftingSystem(undefined, "sram-axs-12")).toEqual({
      status: "unknown",
      code: "shifting-unknown",
    });
    expect(checkShiftingSystem("sram-axs-12", undefined).status).toBe("unknown");
  });
});
