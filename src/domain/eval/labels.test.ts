import { describe, expect, it } from "vitest";
import { evalLabelsSchema } from "@/domain/eval/labels";

const validCase = {
  id: "bike-1",
  wholeBike: "bike-1.jpg",
  closeUps: ["bike-1-cassette.JPG"],
  truth: {
    cassette: { brand: "Shimano", model: "105 R7100", modelCode: "CS-R7101", speeds: 12 },
    saddle: { brand: "Fizik" },
  },
};

describe("evalLabelsSchema", () => {
  it("accepts valid labels and defaults close-ups to []", () => {
    const noCloseUps: Record<string, unknown> = { ...validCase };
    delete noCloseUps.closeUps;
    const labels = evalLabelsSchema.parse({ cases: [validCase, { ...noCloseUps, id: "bike-2" }] });
    expect(labels.cases[1]?.closeUps).toEqual([]);
    expect(labels.cases[0]?.truth.saddle?.model).toBeUndefined();
  });

  it("rejects paths that leave eval/photos/", () => {
    for (const wholeBike of ["../secret.jpg", "sub/bike.jpg", ".hidden.jpg", "bike.txt"]) {
      expect(evalLabelsSchema.safeParse({ cases: [{ ...validCase, wholeBike }] }).success).toBe(
        false,
      );
    }
  });

  it("rejects duplicate case ids", () => {
    expect(evalLabelsSchema.safeParse({ cases: [validCase, validCase] }).success).toBe(false);
  });

  it("rejects unknown slots, empty truth and more than 6 close-ups", () => {
    const bad = [
      { ...validCase, truth: { frame: { brand: "Canyon" } } },
      { ...validCase, truth: {} },
      { ...validCase, closeUps: Array.from({ length: 7 }, (_, i) => `c${i}.jpg`) },
    ];
    for (const item of bad) {
      expect(evalLabelsSchema.safeParse({ cases: [item] }).success).toBe(false);
    }
  });

  it("rejects an empty case list", () => {
    expect(evalLabelsSchema.safeParse({ cases: [] }).success).toBe(false);
  });
});
