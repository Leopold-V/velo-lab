import { describe, expect, it } from "vitest";
import type { Identification } from "@/domain/identification";
import { matchIdentification } from "@/domain/matching";
import { componentSchema } from "@/domain/schemas";
import { z } from "zod";
import sram from "../../data/catalog/drivetrain-sram.json";
import wheels from "../../data/catalog/wheels.json";

const catalog = z.array(componentSchema).parse([...sram, ...wheels]);

function read(slot: Identification["slot"], brand: string, model: string | null) {
  const identification: Identification = {
    slot,
    brand,
    model,
    modelCode: null,
    speeds: null,
    confidence: "medium",
    evidence: "test",
  };
  const { status, candidates } = matchIdentification(identification, catalog);
  return { status, ids: candidates.map((candidate) => candidate.component.id) };
}

describe("matching against the real catalog", () => {
  it("tells the two Rival generations apart when 'eTap' was read", () => {
    const result = read("rearDerailleur", "SRAM", "Rival eTap AXS");
    expect(result.status).toBe("match");
    expect(result.ids[0]).toBe("sram-rival-etap-axs-d1-rd");
  });

  it("asks the rider when only 'Rival AXS' was read", () => {
    const result = read("rearDerailleur", "SRAM", "Rival AXS");
    expect(result.status).toBe("ambiguous");
    expect(result.ids.slice(0, 2).toSorted()).toEqual([
      "sram-rival-axs-e1-rd",
      "sram-rival-etap-axs-d1-rd",
    ]);
  });

  it("finds Elitewheels from the 'ELITE' written on the rim, but not from the brand alone", () => {
    const marvel = read("wheelset", "Elite", "Marvel 50");
    expect(marvel.status).toBe("ambiguous");
    expect(marvel.ids.every((id) => id.startsWith("elitewheels-marvel-50d"))).toBe(true);
    expect(read("wheelset", "Elite", null).status).toBe("none");
  });
});
