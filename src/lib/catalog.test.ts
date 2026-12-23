import { describe, expect, it } from "vitest";
import { CATALOG_FILES, type CatalogFileName, RAW_CATALOG_FILES, getCatalog } from "@/lib/catalog";
import { type Component, type Slot, catalogSchema, componentSchema } from "@/domain/schemas";

/**
 * Data checks for data/catalog/*.json (see data/README.md).
 * These run in CI: a bad entry fails the build instead of reaching users.
 */

/** Plausible weight range per slot, in grams, for what the slot holds (e.g. two tires). */
const WEIGHT_RANGE_G: Record<Slot, [number, number]> = {
  wheelset: [900, 2600],
  tires: [300, 1000],
  cassette: [100, 500],
  chain: [180, 350],
  crankset: [400, 1000],
  rearDerailleur: [140, 450],
  frontDerailleur: [60, 200],
  shifters: [200, 800],
  brakes: [150, 600],
  handlebar: [150, 450],
  stem: [80, 250],
  seatpost: [100, 350],
  saddle: [100, 350],
  pedals: [150, 450],
};

const today = new Date().toISOString().slice(0, 10);
const slug = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const fileNames = Object.keys(CATALOG_FILES) as CatalogFileName[];

describe.each(fileNames)("data/catalog/%s.json", (fileName) => {
  const raw = RAW_CATALOG_FILES[fileName];

  it("is an array of valid components", () => {
    expect(Array.isArray(raw)).toBe(true);
    const items = raw as unknown[];
    items.forEach((item, index) => {
      const result = componentSchema.safeParse(item);
      if (!result.success) {
        const id = (item as { id?: unknown }).id ?? `#${index}`;
        throw new Error(`${fileName}: ${String(id)} is invalid:\n${result.error.message}`);
      }
    });
  });

  const components = (Array.isArray(raw) ? raw : [])
    .map((item) => componentSchema.safeParse(item))
    .flatMap((result) => (result.success ? [result.data] : []));

  it.each(components.map((c) => [c.id, c] as const))("%s follows the conventions", (_, c) => {
    const allowed: readonly Slot[] = CATALOG_FILES[fileName];
    expect(allowed, `slot "${c.slot}" does not belong in ${fileName}.json`).toContain(c.slot);

    expect(c.id.startsWith(`${slug(c.brand)}-`), `id must start with "${slug(c.brand)}-"`).toBe(
      true,
    );

    // A shift-brake system holds the levers and the calipers: both ranges add up.
    const [slotMin, slotMax] = WEIGHT_RANGE_G[c.slot];
    const [extraMin, extraMax] =
      c.slot === "shifters" && c.specs.integratedBrakes ? WEIGHT_RANGE_G.brakes : [0, 0];
    const [min, max] = [slotMin + extraMin, slotMax + extraMax];
    expect(
      c.weightGrams >= min && c.weightGrams <= max,
      `${c.weightGrams} g is outside the plausible ${c.slot} range ${min}–${max} g: check the source (tires and pedals are pairs)`,
    ).toBe(true);

    for (const source of c.sources) {
      expect(source.url.startsWith("https://"), `source must use https: ${source.url}`).toBe(true);
      expect(source.note, `every source needs a note saying what it backs`).toBeTruthy();
      expect(source.retrievedAt.slice(0, 10) <= today, "retrievedAt is in the future").toBe(true);
    }

    if (c.msrpEur !== undefined) {
      const backsPrice = c.sources.some((s) => /price|msrp|rrp/i.test(s.note ?? ""));
      expect(backsPrice, "msrpEur needs a source whose note mentions the price").toBe(true);
    }
  });
});

describe("catalog", () => {
  it("parses as one catalog with unique ids", () => {
    const merged = fileNames.flatMap((name) => RAW_CATALOG_FILES[name] as unknown[]);
    const result = catalogSchema.safeParse(merged);
    expect(result.success, result.success ? "" : result.error.message).toBe(true);
    const catalog: readonly Component[] = getCatalog();
    expect(catalog.length).toBe(merged.length);
  });
});
