/**
 * FAKE TEST DATA — for unit tests only.
 * "Testbrand" parts do not exist; weights, prices and specs are made up and must never be shown
 * to users or copied into `data/`.
 */
import type { Bike, Component, ComponentOf, Slot } from "@/domain/schemas";

const source = [{ url: "https://example.com/testbrand", retrievedAt: "2026-12-19" }];

function fake<S extends Slot>(
  slot: S,
  id: string,
  weightGrams: number,
  msrpEur: number | undefined,
  specs: ComponentOf<S>["specs"],
): ComponentOf<S> {
  // Constructing one union member from a generic slot needs a cast; the catalog test re-parses
  // every fixture with `catalogSchema`.
  return {
    id,
    slot,
    brand: "Testbrand",
    model: `Fake ${id}`,
    weightGrams,
    ...(msrpEur === undefined ? {} : { msrpEur }),
    specs,
    sources: source,
  } as ComponentOf<S>;
}

export const fakeWheelsetDisc = fake("wheelset", "testbrand-wheelset-disc", 1500, 1000, {
  brakeType: "disc",
  rotorMount: "centerlock",
  frontAxle: "thru-12x100",
  rearAxle: "thru-12x142",
  freehubBodies: ["shimano-hg-11", "shimano-hg-l2-12"],
  alternativeFreehubBodies: ["sram-xdr"],
  rimInternalWidthMm: 21,
  recommendedTireWidthMm: { minMm: 25, maxMm: 32 },
  hookless: false,
  tubelessReady: true,
});

export const fakeWheelsetHookless = fake("wheelset", "testbrand-wheelset-hookless", 1300, 2000, {
  brakeType: "disc",
  rotorMount: "centerlock",
  frontAxle: "thru-12x100",
  rearAxle: "thru-12x142",
  freehubBodies: ["shimano-hg-l2-12"],
  rimInternalWidthMm: 25,
  recommendedTireWidthMm: { minMm: 28, maxMm: 40 },
  hookless: true,
  tubelessReady: true,
});

export const fakeWheelsetRim = fake("wheelset", "testbrand-wheelset-rim", 1600, 500, {
  brakeType: "rim",
  frontAxle: "qr-100",
  rearAxle: "qr-130",
  freehubBodies: ["shimano-hg-11"],
});

export const fakeTires28 = fake("tires", "testbrand-tires-28", 500, 100, {
  widthMm: 28,
  tubelessReady: true,
});

export const fakeTires25Tube = fake("tires", "testbrand-tires-25-tube", 450, 80, {
  widthMm: 25,
  tubelessReady: false,
});

export const fakeTires35 = fake("tires", "testbrand-tires-35", 700, 120, {
  widthMm: 35,
  tubelessReady: true,
});

export const fakeCassette12 = fake("cassette", "testbrand-cassette-12-11-30", 300, 200, {
  speeds: 12,
  mount: "shimano-hg-l2-12",
  smallestCog: 11,
  largestCog: 30,
});

export const fakeCassette12Xdr = fake("cassette", "testbrand-cassette-12-xdr-10-33", 280, 250, {
  speeds: 12,
  mount: "sram-xdr",
  smallestCog: 10,
  largestCog: 33,
});

export const fakeCassette12Big = fake("cassette", "testbrand-cassette-12-11-36", 380, 180, {
  speeds: 12,
  mount: "shimano-hg-l2-12",
  smallestCog: 11,
  largestCog: 36,
});

export const fakeCassette11 = fake("cassette", "testbrand-cassette-11-11-28", 250, 90, {
  speeds: 11,
  mount: "shimano-hg-11",
  smallestCog: 11,
  largestCog: 28,
});

export const fakeChain12 = fake("chain", "testbrand-chain-12", 250, 50, { speeds: 12 });

export const fakeCrankset12 = fake("crankset", "testbrand-crankset-12", 700, 400, {
  speeds: 12,
  chainrings: [50, 34],
});

export const fakeRearDerailleur12 = fake("rearDerailleur", "testbrand-rd-12", 250, 300, {
  speeds: 12,
  shiftingSystem: "shimano-di2-12",
  maxCog: 34,
});

export const fakeRearDerailleur12Axs = fake("rearDerailleur", "testbrand-rd-12-axs", 270, 400, {
  speeds: 12,
  shiftingSystem: "sram-axs-12",
  maxCog: 36,
});

export const fakeFrontDerailleur12 = fake("frontDerailleur", "testbrand-fd-12", 100, 200, {
  speeds: 12,
  shiftingSystem: "shimano-di2-12",
});

export const fakeShifters12 = fake("shifters", "testbrand-shifters-12", 350, 600, {
  speeds: 12,
  shiftingSystem: "shimano-di2-12",
});

export const fakeBrakesDisc = fake("brakes", "testbrand-brakes-disc", 300, 300, {
  brakeType: "disc",
  rotorMount: "centerlock",
});

export const fakeBrakesDisc6Bolt = fake("brakes", "testbrand-brakes-disc-6-bolt", 320, 250, {
  brakeType: "disc",
  rotorMount: "6-bolt",
});

export const fakeBrakesRim = fake("brakes", "testbrand-brakes-rim", 330, 150, {
  brakeType: "rim",
});

/** A complete shift-brake system (levers + calipers weighed and priced as one, like SRAM HRD). */
export const fakeShiftBrakeSystem = fake("shifters", "testbrand-shift-brake-system", 750, 900, {
  speeds: 12,
  shiftingSystem: "sram-axs-12",
  integratedBrakes: { brakeType: "disc", rotorMount: "centerlock" },
});

/** The same kind of system with rim brakes, to test brake-type rules through the system. */
export const fakeShiftBrakeSystemRim = fake(
  "shifters",
  "testbrand-shift-brake-system-rim",
  700,
  500,
  {
    speeds: 12,
    shiftingSystem: "sram-axs-12",
    integratedBrakes: { brakeType: "rim" },
  },
);

/** No msrp on purpose (tests "unpriced" handling). */
export const fakeSaddleNoPrice = fake("saddle", "testbrand-saddle-no-price", 200, undefined, {});

export const fakeSaddleLight = fake("saddle", "testbrand-saddle-light", 150, 150, {});

export const fakeCatalog: readonly Component[] = [
  fakeWheelsetDisc,
  fakeWheelsetHookless,
  fakeWheelsetRim,
  fakeTires28,
  fakeTires25Tube,
  fakeTires35,
  fakeCassette12,
  fakeCassette12Xdr,
  fakeCassette12Big,
  fakeCassette11,
  fakeChain12,
  fakeCrankset12,
  fakeRearDerailleur12,
  fakeRearDerailleur12Axs,
  fakeFrontDerailleur12,
  fakeShifters12,
  fakeShiftBrakeSystem,
  fakeShiftBrakeSystemRim,
  fakeBrakesDisc,
  fakeBrakesDisc6Bolt,
  fakeBrakesRim,
  fakeSaddleNoPrice,
  fakeSaddleLight,
];

/** A fully identified, consistent 12-speed disc bike built from the fake catalog. */
export const fakeBike: Bike = {
  id: "fake-bike",
  name: "Fake test bike",
  constraints: {
    brakeType: "disc",
    frontAxle: "thru-12x100",
    rearAxle: "thru-12x142",
    maxTireWidthMm: 32,
  },
  parts: {
    wheelset: { componentId: fakeWheelsetDisc.id },
    tires: { componentId: fakeTires28.id },
    cassette: { componentId: fakeCassette12.id },
    chain: { componentId: fakeChain12.id },
    crankset: { componentId: fakeCrankset12.id },
    rearDerailleur: { componentId: fakeRearDerailleur12.id },
    frontDerailleur: { componentId: fakeFrontDerailleur12.id },
    shifters: { componentId: fakeShifters12.id },
    brakes: { componentId: fakeBrakesDisc.id },
    saddle: { componentId: fakeSaddleNoPrice.id },
  },
};

/** A bike with an integrated shift-brake system: the brakes slot is left unidentified. */
export const fakeBikeWithSystem: Bike = {
  ...fakeBike,
  id: "fake-bike-system",
  parts: {
    ...fakeBike.parts,
    rearDerailleur: { componentId: fakeRearDerailleur12Axs.id },
    frontDerailleur: undefined,
    shifters: { componentId: fakeShiftBrakeSystem.id },
    brakes: { unknown: true },
  },
};
