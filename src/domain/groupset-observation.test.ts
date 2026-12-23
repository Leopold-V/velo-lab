import { describe, expect, it } from "vitest";
import { agreedBrand, brandFromAnswer, type GroupsetAnswer } from "./groupset-observation";

const sram: GroupsetAnswer = {
  frontDerailleurVisible: true,
  frontDerailleurBattery: true,
  groupset: "SRAM",
  confidence: "high",
};
const shimano: GroupsetAnswer = {
  ...sram,
  frontDerailleurBattery: false,
  groupset: "Shimano",
};

describe("brandFromAnswer", () => {
  it("accepts a brand backed by what was seen", () => {
    expect(brandFromAnswer(sram)).toBe("SRAM");
    expect(brandFromAnswer(shimano)).toBe("Shimano");
  });

  it("refuses a brand without evidence, or against it", () => {
    expect(brandFromAnswer({ ...shimano, frontDerailleurVisible: false })).toBeNull();
    expect(brandFromAnswer({ ...shimano, frontDerailleurBattery: null })).toBeNull();
    expect(brandFromAnswer({ ...sram, frontDerailleurBattery: false })).toBeNull();
    expect(brandFromAnswer({ ...sram, confidence: "low" })).toBeNull();
    expect(brandFromAnswer({ ...sram, groupset: null })).toBeNull();
  });
});

describe("agreedBrand", () => {
  it("needs both answers to agree", () => {
    expect(agreedBrand([sram, sram])).toBe("SRAM");
    expect(agreedBrand([sram, shimano])).toBeNull();
    expect(agreedBrand([sram, null])).toBeNull();
    expect(agreedBrand([sram])).toBeNull();
    expect(agreedBrand([])).toBeNull();
  });
});
