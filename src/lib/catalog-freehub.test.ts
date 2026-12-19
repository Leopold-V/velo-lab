import { describe, expect, it } from "vitest";
import { getCatalog } from "@/lib/catalog";
import { checkFreehubBody } from "@/domain/compatibility";
import type { Component } from "@/domain/schemas";

/** Regression tests on the real catalog for Shimano freehub bodies (docs/research/catalog-shimano.md). */
const byId = (id: string): Component => {
  const component = getCatalog().find((c) => c.id === id);
  if (!component) throw new Error(`missing catalog entry ${id}`);
  return component;
};
const cassette = (id: string) => {
  const c = byId(id);
  if (c.slot !== "cassette") throw new Error(`${id} is not a cassette`);
  return c.specs;
};
const wheel = (id: string) => {
  const c = byId(id);
  if (c.slot !== "wheelset") throw new Error(`${id} is not a wheelset`);
  return c.specs;
};

describe("Shimano freehub bodies in the catalog", () => {
  it("a 105 12-speed cassette fits Dura-Ace WH-R9270 (HG L2 body)", () => {
    expect(
      checkFreehubBody(cassette("shimano-cs-r7101-11-34"), wheel("shimano-wh-r9270-c50-tl")).status,
    ).toBe("ok");
  });

  it("an 11-speed cassette does not fit Dura-Ace WH-R9270", () => {
    expect(
      checkFreehubBody(cassette("shimano-cs-r7000-11-28"), wheel("shimano-wh-r9270-c50-tl")).status,
    ).toBe("incompatible");
  });

  it("12- and 11-speed cassettes both fit a standard HG road wheel (WH-RS171)", () => {
    for (const id of ["shimano-cs-r8101-11-30", "shimano-cs-r8000-11-28"]) {
      expect(checkFreehubBody(cassette(id), wheel("shimano-wh-rs171")).status).toBe("ok");
    }
  });
});
