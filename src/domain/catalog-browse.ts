import { compactForm, normalizeTokens } from "./matching";
import type { Catalog, Component, Slot } from "./schemas";

/**
 * Browsing the catalog (filters, search, sort) and comparing parts of one slot.
 * Pure and deterministic; weights and prices only ever come from the catalog entries.
 */

export type CatalogCategory = "drivetrain" | "wheels" | "cockpit";

export const SLOT_CATEGORY: Record<Slot, CatalogCategory> = {
  wheelset: "wheels",
  tires: "wheels",
  cassette: "drivetrain",
  chain: "drivetrain",
  crankset: "drivetrain",
  rearDerailleur: "drivetrain",
  frontDerailleur: "drivetrain",
  shifters: "drivetrain",
  brakes: "drivetrain",
  handlebar: "cockpit",
  stem: "cockpit",
  seatpost: "cockpit",
  saddle: "cockpit",
  pedals: "drivetrain",
};

export type CatalogSort = "lightest" | "heaviest" | "cheapest" | "priciest" | "brand";

export interface CatalogFilters {
  slot?: Slot | null;
  category?: CatalogCategory | null;
  brand?: string | null;
  query?: string;
  sort?: CatalogSort;
}

export function catalogBrands(catalog: Catalog): string[] {
  return [...new Set(catalog.map((component) => component.brand))].sort((a, b) =>
    a.localeCompare(b),
  );
}

function matchesQuery(component: Component, query: string): boolean {
  const tokens = normalizeTokens(query);
  if (tokens.length === 0) return true;
  const text = `${component.brand} ${component.model} ${component.modelCode ?? ""}`;
  const componentTokens = new Set(normalizeTokens(text));
  const compactQuery = compactForm(query);
  if (compactQuery.length >= 3 && compactForm(text).includes(compactQuery)) return true;
  return tokens.every(
    (token) =>
      componentTokens.has(token) ||
      [...componentTokens].some((candidate) => candidate.startsWith(token)),
  );
}

const byName = (a: Component, b: Component) =>
  a.brand.localeCompare(b.brand) || a.model.localeCompare(b.model);

export function filterCatalog(catalog: Catalog, filters: CatalogFilters): Component[] {
  const sort = filters.sort ?? "lightest";
  const last = Number.POSITIVE_INFINITY;
  return catalog
    .filter((component) => !filters.slot || component.slot === filters.slot)
    .filter((component) => !filters.category || SLOT_CATEGORY[component.slot] === filters.category)
    .filter((component) => !filters.brand || component.brand === filters.brand)
    .filter((component) => matchesQuery(component, filters.query ?? ""))
    .sort((a, b) => {
      switch (sort) {
        case "heaviest":
          return b.weightGrams - a.weightGrams || byName(a, b);
        case "cheapest":
          return (a.msrpEur ?? last) - (b.msrpEur ?? last) || byName(a, b);
        case "priciest":
          return (b.msrpEur ?? -1) - (a.msrpEur ?? -1) || byName(a, b);
        case "brand":
          return byName(a, b);
        default:
          return a.weightGrams - b.weightGrams || byName(a, b);
      }
    });
}

/** Parse compare ids from the URL (?ids=a,b,c): deduped, known, same slot as the first, max 3. */
export function resolveCompareParts(catalog: Catalog, idsParam: string | null): Component[] {
  if (!idsParam) return [];
  const seen = new Set<string>();
  const parts: Component[] = [];
  for (const id of idsParam.split(",")) {
    const trimmed = id.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    const component = catalog.find((candidate) => candidate.id === trimmed);
    if (!component) continue;
    if (parts.length > 0 && component.slot !== parts[0]?.slot) continue;
    parts.push(component);
    if (parts.length === 3) break;
  }
  return parts;
}

export interface CompareRow {
  component: Component;
  /** Euros per gram saved vs the heaviest compared part; null when not honestly computable. */
  eurPerGramVsHeaviest: number | null;
  isLightest: boolean;
  isCheapest: boolean;
  isBestPerGram: boolean;
}

/**
 * €/g is only shown against the heaviest part of the comparison and only when both prices
 * exist and the part is actually lighter — otherwise null, never invented.
 */
export function compareParts(parts: readonly Component[]): CompareRow[] {
  const heaviest = parts.reduce<Component | undefined>(
    (max, part) => (!max || part.weightGrams > max.weightGrams ? part : max),
    undefined,
  );
  const priced = parts.filter((part) => part.msrpEur !== undefined);
  const rows = parts.map((component) => {
    let eurPerGramVsHeaviest: number | null = null;
    if (
      heaviest &&
      component.id !== heaviest.id &&
      component.msrpEur !== undefined &&
      heaviest.msrpEur !== undefined &&
      component.weightGrams < heaviest.weightGrams
    ) {
      eurPerGramVsHeaviest =
        (component.msrpEur - heaviest.msrpEur) / (heaviest.weightGrams - component.weightGrams);
    }
    return {
      component,
      eurPerGramVsHeaviest,
      isLightest: parts.every((part) => component.weightGrams <= part.weightGrams),
      isCheapest:
        component.msrpEur !== undefined &&
        priced.every((part) => component.msrpEur! <= part.msrpEur!),
      isBestPerGram: false,
    };
  });
  const perGram = rows
    .map((row) => row.eurPerGramVsHeaviest)
    .filter((value): value is number => value !== null);
  if (perGram.length > 0) {
    const best = Math.min(...perGram);
    for (const row of rows) row.isBestPerGram = row.eurPerGramVsHeaviest === best;
  }
  return rows;
}

/** Key specs of a part as ordered key/value pairs; the UI translates keys and enum values. */
export function specEntries(component: Component): { key: string; value: string }[] {
  const specs = component.specs as Record<string, unknown>;
  return Object.entries(specs)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => ({
      key,
      value: Array.isArray(value)
        ? value.join(" / ")
        : typeof value === "object" && value !== null
          ? Object.values(value).join("–")
          : String(value),
    }));
}
