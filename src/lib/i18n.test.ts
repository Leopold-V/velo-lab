import { describe, expect, it } from "vitest";

import {
  formatEur,
  formatEurDelta,
  formatEurPerGram,
  formatGrams,
  formatKg,
} from "@/domain/format";
import { DICTIONARIES, translate } from "./i18n";

describe("i18n dictionary", () => {
  it("has complete fr and en keys with no empty strings", () => {
    const enKeys = Object.keys(DICTIONARIES.en).sort();
    const frKeys = Object.keys(DICTIONARIES.fr).sort();
    expect(frKeys).toEqual(enKeys);
    for (const locale of ["fr", "en"] as const) {
      for (const value of Object.values(DICTIONARIES[locale])) {
        expect(value.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("uses French cycling terminology by default", () => {
    expect(translate("fr", "slot.rearDerailleur")).toBe("Dérailleur arrière");
    expect(translate("fr", "slot.crankset")).toBe("Pédalier");
    expect(translate("fr", "slot.handlebar")).toBe("Cintre");
    expect(translate("fr", "fit.incompatiblePlain")).toBe("Ne convient pas");
    expect(translate("fr", "totals.bikeValue")).toBe("Valeur du vélo");
  });

  it("interpolates template variables", () => {
    expect(translate("fr", "review.found", { count: 8 })).toBe("Nous avons trouvé 8 pièces");
    expect(translate("en", "review.found", { count: 8 })).toBe("We found 8 parts");
  });
});

describe("French number formatting", () => {
  it("formats grams, kilograms and euros the French way", () => {
    // fr-FR uses narrow no-break spaces as thousands separators.
    expect(formatGrams(1900, "fr").replace(/[\u202f\u00a0]/g, " ")).toBe("1 900 g");
    expect(formatKg(8620, "fr")).toBe("8,62 kg");
    expect(formatEur(1099, "fr").replace(/[\u202f\u00a0]/g, " ")).toBe("1 099 €");
    expect(formatEurDelta(-40, "fr").replace(/[\u202f\u00a0]/g, " ")).toBe("−40 €");
    expect(formatEurPerGram(2.62, "fr").replace(/[\u202f\u00a0]/g, " ")).toBe("2,62 €");
  });

  it("keeps English formatting unchanged", () => {
    expect(formatGrams(1900, "en")).toBe("1,900 g");
    expect(formatKg(8620, "en")).toBe("8.62 kg");
    expect(formatEur(1099, "en")).toBe("€1,099");
  });
});
