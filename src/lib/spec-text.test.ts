import { describe, expect, it } from "vitest";
import { formatSpecValue } from "./spec-text";
import { DICTIONARIES, type MessageKey } from "./i18n";

const tFr = (key: MessageKey) => DICTIONARIES.fr[key];

describe("formatSpecValue (French)", () => {
  it("names standards instead of showing slugs", () => {
    expect(formatSpecValue("rearAxle", "thru-12x142", tFr, "fr")).not.toContain("thru-");
    expect(formatSpecValue("rotorMount", "centerlock", tFr, "fr")).toBe("Center Lock");
    expect(formatSpecValue("freehubBodies", ["shimano-hg-11", "sram-xdr"], tFr, "fr")).toBe(
      "Shimano HG / SRAM XDR",
    );
  });

  it("formats booleans, lengths and ranges", () => {
    expect(formatSpecValue("hookless", true, tFr, "fr")).toBe(DICTIONARIES.fr["spec.yes"]);
    expect(formatSpecValue("rimInternalWidthMm", 21, tFr, "fr")).toBe("21 mm");
    expect(formatSpecValue("crankLengthMm", 172.5, tFr, "fr")).toBe("172,5 mm");
    expect(formatSpecValue("recommendedTireWidthMm", { minMm: 25, maxMm: 32 }, tFr, "fr")).toBe(
      "25–32 mm",
    );
  });

  it("describes an integrated brake system", () => {
    const text = formatSpecValue("integratedBrakes", { brakeType: "disc" }, tFr, "fr");
    expect(text.toLowerCase()).toContain("disque");
  });

  it("falls back to the raw value for unknown strings and shows a dash for missing ones", () => {
    expect(formatSpecValue("model", "R8100", tFr, "fr")).toBe("R8100");
    expect(formatSpecValue("rotorMount", undefined, tFr, "fr")).toBe("—");
  });
});
