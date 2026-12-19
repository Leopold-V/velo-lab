import { describe, expect, it } from "vitest";
import { checkTireRim } from "./tire-rim";

const hooked = { recommendedTireWidthMm: { minMm: 25, maxMm: 32 }, hookless: false };
const hookless = { recommendedTireWidthMm: { minMm: 28, maxMm: 40 }, hookless: true };

describe("checkTireRim", () => {
  it("is ok inside the recommended range (bounds included)", () => {
    expect(checkTireRim({ widthMm: 28, tubelessReady: false }, hooked)).toEqual({
      status: "ok",
      code: "tire-rim-ok",
    });
    expect(checkTireRim({ widthMm: 25 }, hooked).status).toBe("ok");
    expect(checkTireRim({ widthMm: 32 }, hooked).status).toBe("ok");
  });

  it("warns outside the recommended range on a hooked rim", () => {
    expect(checkTireRim({ widthMm: 23 }, hooked)).toEqual({
      status: "warning",
      code: "tire-narrower-than-recommended",
    });
    expect(checkTireRim({ widthMm: 35 }, hooked)).toEqual({
      status: "warning",
      code: "tire-wider-than-recommended",
    });
  });

  it("is incompatible when a hookless rim gets a non-tubeless tire", () => {
    expect(checkTireRim({ widthMm: 30, tubelessReady: false }, hookless)).toEqual({
      status: "incompatible",
      code: "hookless-needs-tubeless-tire",
    });
  });

  it("is incompatible when a tire is below the minimum width of a hookless rim", () => {
    expect(checkTireRim({ widthMm: 25, tubelessReady: true }, hookless)).toEqual({
      status: "incompatible",
      code: "tire-too-narrow-for-hookless-rim",
    });
  });

  it("is ok for a tubeless tire in range on a hookless rim", () => {
    expect(checkTireRim({ widthMm: 30, tubelessReady: true }, hookless).status).toBe("ok");
  });

  it("warns when a tire is wider than recommended on a hookless rim", () => {
    expect(checkTireRim({ widthMm: 45, tubelessReady: true }, hookless).status).toBe("warning");
  });

  it("is unknown when the tire's tubeless status is missing on a hookless rim", () => {
    expect(checkTireRim({ widthMm: 30 }, hookless)).toEqual({
      status: "unknown",
      code: "tire-tubeless-unknown",
    });
  });

  it("is unknown when hookless is missing and the tire is not known to be tubeless-ready", () => {
    const range = { recommendedTireWidthMm: { minMm: 25, maxMm: 32 } };
    expect(checkTireRim({ widthMm: 28, tubelessReady: false }, range)).toEqual({
      status: "unknown",
      code: "rim-hookless-unknown",
    });
    expect(checkTireRim({ widthMm: 28, tubelessReady: true }, range).status).toBe("ok");
  });

  it("warns about a narrow tire even when the hookless flag is missing", () => {
    const range = { recommendedTireWidthMm: { minMm: 25, maxMm: 32 } };
    expect(checkTireRim({ widthMm: 23, tubelessReady: true }, range)).toEqual({
      status: "warning",
      code: "tire-narrower-than-recommended",
    });
  });

  it("is unknown when the recommended range is missing", () => {
    expect(checkTireRim({ widthMm: 28, tubelessReady: true }, { hookless: false })).toEqual({
      status: "unknown",
      code: "tire-rim-range-unknown",
    });
  });

  it("still reports a hookless incompatibility when the range is missing", () => {
    expect(checkTireRim({ widthMm: 28, tubelessReady: false }, { hookless: true }).status).toBe(
      "incompatible",
    );
  });

  it("is unknown when the tire or the wheel is missing", () => {
    expect(checkTireRim(undefined, hooked)).toEqual({
      status: "unknown",
      code: "tire-rim-unknown",
    });
    expect(checkTireRim({ widthMm: 28 }, undefined).status).toBe("unknown");
  });
});
