import { describe, expect, it } from "vitest";
import { worstStatus } from "./types";

describe("worstStatus", () => {
  it("ranks incompatible > warning > unknown > ok", () => {
    expect(worstStatus(["ok", "unknown", "warning", "incompatible"])).toBe("incompatible");
    expect(worstStatus(["ok", "unknown", "warning"])).toBe("warning");
    expect(worstStatus(["ok", "unknown"])).toBe("unknown");
    expect(worstStatus(["ok"])).toBe("ok");
  });

  it("returns ok for no results", () => {
    expect(worstStatus([])).toBe("ok");
  });
});
