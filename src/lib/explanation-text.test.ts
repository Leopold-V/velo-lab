import { describe, expect, it } from "vitest";
import { checkSwap } from "@/domain/compatibility";
import { EXPLANATION_KEYS, EXTRA_PART_KEYS, explainSwap } from "@/domain/explanations";
import type { Bike, Component, Slot } from "@/domain/schemas";
import { getCatalog } from "./catalog";
import { renderExplanationItem, renderExtraPart } from "./explanation-text";
import { DICTIONARIES, translate, type Locale } from "./i18n";

const catalog = getCatalog();

function part(id: string): Component {
  const component = catalog.find((c) => c.id === id);
  if (component === undefined) throw new Error(`missing catalog part ${id}`);
  return component;
}

/** A Shimano Ultegra Di2 12-speed disc bike built from real catalog parts. */
const shimanoBike: Bike = {
  id: "shimano-12s",
  name: "Shimano 12s",
  constraints: {
    brakeType: "disc",
    frontAxle: "thru-12x100",
    rearAxle: "thru-12x142",
    maxTireWidthMm: 32,
  },
  parts: {
    wheelset: { componentId: "shimano-wh-rs171" },
    tires: { componentId: "continental-grand-prix-5000-s-tr-28" },
    cassette: { componentId: "shimano-cs-r8101-11-34" },
    chain: { componentId: "shimano-cn-m8100" },
    crankset: { componentId: "shimano-fc-r8100-170-52-36" },
    rearDerailleur: { componentId: "shimano-rd-r8150" },
    frontDerailleur: { componentId: "shimano-fd-r8150" },
    shifters: { componentId: "shimano-st-r8170" },
    brakes: { componentId: "shimano-br-r8170" },
  },
};

function sentences(bike: Bike, slot: Slot, id: string, locale: Locale) {
  const candidate = part(id);
  const check = checkSwap(bike, catalog, slot, candidate);
  const explanation = explainSwap({ bike, catalog, slot, candidate, check });
  const t = (key: Parameters<typeof translate>[1], vars?: Record<string, string | number>) =>
    translate(locale, key, vars);
  return {
    status: explanation.status,
    items: explanation.items.map((item) => renderExplanationItem(item, t, locale)),
    extraParts: explanation.extraParts.map((item) => renderExtraPart(item, t, locale)),
  };
}

function placeholders(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1] ?? "").sort();
}

describe("explanation messages", () => {
  it("exist in both languages with the same placeholders", () => {
    for (const key of [...EXPLANATION_KEYS, ...EXTRA_PART_KEYS]) {
      expect(placeholders(DICTIONARIES.fr[key]), key).toEqual(placeholders(DICTIONARIES.en[key]));
    }
  });
});

describe("rendered swap explanations on a real Shimano 12-speed bike", () => {
  it("Zipp 303 S: needs a Shimano HG freehub body, everything else carries over", () => {
    const fr = sentences(shimanoBike, "wheelset", "zipp-303-s", "fr");
    expect(fr.status).toBe("warning");
    expect(fr.items[0]).toBe(
      "Votre cassette Shimano HG demande un autre corps de roue libre sur ces roues : il existe en option, à acheter en plus.",
    );
    expect(fr.extraParts).toEqual(["Corps de roue libre Shimano HG (vendu séparément)"]);
    const en = sentences(shimanoBike, "wheelset", "zipp-303-s", "en");
    expect(en.extraParts).toEqual(["Shimano HG freehub body (sold separately)"]);
  });

  it("Mavic Ksyrium SL: rim-brake wheels on a disc frame do not fit", () => {
    const fr = sentences(shimanoBike, "wheelset", "mavic-ksyrium-sl", "fr");
    expect(fr.status).toBe("incompatible");
    expect(fr.items[0]).toBe(
      "Roues pour freins sur jante, alors que votre cadre est prévu pour freins à disque : elles ne s'y montent pas.",
    );
    const en = sentences(shimanoBike, "wheelset", "mavic-ksyrium-sl", "en");
    expect(en.items[0]).toBe(
      "Wheels for rim brakes, but your frame is built for disc brakes: they won't fit.",
    );
  });

  it("Roval Rapide CLX II: the mockup's full carry-over sentence (cassette and rotors)", () => {
    // Shimano calipers specify Center Lock rotors (catalog rotorMount), so nothing is unknown.
    const fr = sentences(shimanoBike, "wheelset", "roval-rapide-clx-ii", "fr");
    expect(fr.status).toBe("ok");
    expect(fr.items[0]).toBe(
      "Mêmes axes que votre vélo (axe traversant 12 × 142 mm à l'arrière) et corps de roue libre Shimano HG : votre cassette et vos disques se remontent tels quels.",
    );
    const en = sentences(shimanoBike, "wheelset", "roval-rapide-clx-ii", "en");
    expect(en.items[0]).toBe(
      "Same axles as your bike (12 × 142 mm thru-axle at the rear) and a Shimano HG freehub, so your cassette and rotors carry over.",
    );
  });

  it("Fulcrum Wind 42: rotor mount not in the catalog is said, not guessed", () => {
    const fr = sentences(shimanoBike, "wheelset", "fulcrum-wind-42", "fr");
    expect(fr.status).toBe("unknown");
    expect(fr.items).toContain(
      "Le catalogue ne précise pas tout ce qu'il faut pour vérifier le montage des disques et la plage de pneus conseillée pour la jante.",
    );
  });

  it("never leaves a placeholder or an empty sentence in any swap of the catalog", () => {
    for (const slot of ["wheelset", "tires", "cassette", "rearDerailleur", "brakes"] as const) {
      for (const candidate of catalog.filter((c) => c.slot === slot)) {
        for (const locale of ["fr", "en"] as const) {
          const out = sentences(shimanoBike, slot, candidate.id, locale);
          for (const text of [...out.items, ...out.extraParts]) {
            expect(text, `${candidate.id} ${locale}`).not.toMatch(/[{}]/);
            expect(text.trim().length).toBeGreaterThan(0);
          }
        }
      }
    }
  });
});
