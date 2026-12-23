import { describe, expect, it } from "vitest";
import { getBikeBuilds } from "@/lib/bike-builds";
import { getCatalog } from "@/lib/catalog";
import { factoryPartApplies, matchBike } from "./bike-matching";
import type { Identification } from "./identification";

const catalog = getCatalog();
const builds = getBikeBuilds();
const FRAME = ["CANYON (down tube)", "ULTIMATE CF SL (seat stay)"];

function reading(
  slot: Identification["slot"],
  brand: string | null,
  model: string | null,
  confidence: Identification["confidence"] = "medium",
): Identification {
  return { slot, brand, model, modelCode: null, speeds: null, confidence, evidence: "test" };
}
const match = (markings: string[], identifications: Identification[]) =>
  matchBike({ markings, identifications }, builds, catalog);
const groupsets = (result: ReturnType<typeof matchBike>) =>
  new Set(result.candidates.map(({ build }) => build.groupset.split(" ")[0]));

describe("matchBike", () => {
  it("offers SRAM and Shimano versions when only the frame was read", () => {
    const result = match(FRAME, [reading("crankset", null, null, "low")]);
    expect(result.status).toBe("ambiguous");
    expect(groupsets(result)).toEqual(new Set(["SRAM", "Shimano"]));
  });

  it("keeps only SRAM versions when the parts read are SRAM", () => {
    const result = match(FRAME, [
      reading("crankset", "SRAM", "Rival AXS"),
      reading("rearDerailleur", "SRAM", "Rival AXS"),
    ]);
    expect(groupsets(result)).toEqual(new Set(["SRAM"]));
  });

  it("keeps only Shimano versions when the parts read are Shimano", () => {
    const result = match(FRAME, [
      reading("rearDerailleur", "Shimano", "Ultegra Di2"),
      reading("shifters", "Shimano", null),
    ]);
    expect(groupsets(result)).toEqual(new Set(["Shimano"]));
    expect(result.candidates[0]?.build.name).toBe("Ultimate CF SL 8 Di2");
  });

  it("uses other factory parts to order the versions", () => {
    const result = match(FRAME, [
      reading("shifters", "SRAM", "Rival eTap AXS"),
      reading("tires", "Schwalbe", "One", "high"),
    ]);
    expect(result.candidates[0]?.build.parts.tires).toMatchObject({ brand: "Schwalbe" });
  });

  it("is not thrown off by one weak wrong guess", () => {
    const result = match(FRAME, [reading("crankset", "Shimano", null, "low")]);
    expect(groupsets(result).has("SRAM")).toBe(true);
  });

  it("follows the groupset question, even against one doubtful part", () => {
    const result = matchBike(
      {
        markings: FRAME,
        identifications: [reading("shifters", "Shimano", null)],
        groupsetBrand: "SRAM",
      },
      builds,
      catalog,
    );
    expect(groupsets(result)).toEqual(new Set(["SRAM"]));
  });

  it("offers the maker's bikes as a question when only the maker was read", () => {
    const result = match(["CANYON"], [reading("tires", "Schwalbe", "One", "high")]);
    expect(result.status).toBe("ambiguous");
    expect(result.candidates.length).toBeGreaterThan(1);
  });

  it("finds the frame name on another part, and needs the right maker", () => {
    expect(match([], [reading("seatpost", "Canyon", "Ultimate CF SL")]).status).not.toBe("none");
    expect(match(["TREK", "ULTIMATE"], []).status).toBe("none");
  });
});

describe("factoryPartApplies", () => {
  const rival = builds.find((build) => build.id === "canyon-2024-ultimate-cf-sl-7-axs");
  const part = (slot: Identification["slot"]) => {
    const found = rival?.parts[slot];
    if (!found) throw new Error(`no factory ${slot}`);
    return found;
  };

  it("fills parts the photo did not show or name", () => {
    expect(factoryPartApplies(undefined, part("chain"), catalog)).toBe(true);
    expect(factoryPartApplies(reading("crankset", null, null), part("crankset"), catalog)).toBe(
      true,
    );
  });

  it("keeps the factory part when the reading agrees with it", () => {
    const tire = reading("tires", "Schwalbe", "One", "high");
    expect(factoryPartApplies(tire, part("tires"), catalog)).toBe(true);
  });

  it("keeps what the photo shows when wheels or tires were changed", () => {
    const wheels = reading("wheelset", "Elite", "Marvel 50");
    expect(factoryPartApplies(wheels, part("wheelset"), catalog)).toBe(false);
    const guess = reading("wheelset", "Zipp", null, "low");
    expect(factoryPartApplies(guess, part("wheelset"), catalog)).toBe(true);
  });

  it("trusts the confirmed groupset over a doubtful reading, not over a sure one", () => {
    const doubtful = reading("rearDerailleur", "Shimano", "Ultegra", "medium");
    expect(factoryPartApplies(doubtful, part("rearDerailleur"), catalog)).toBe(true);
    const sure = { ...reading("rearDerailleur", "Shimano", null, "high"), modelCode: "RD-R8150" };
    expect(factoryPartApplies(sure, part("rearDerailleur"), catalog)).toBe(false);
  });
});
