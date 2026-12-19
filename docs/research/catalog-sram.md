# Catalog research — SRAM road AXS drivetrain

> Researched 2026-12-19 by a research agent. Data: `data/catalog/drivetrain-sram.json` (17 entries).
> Each entry's own `sources` hold the exact URL and what it backs; this note records the method,
> what was left out, and what to double-check.

## Method

- sram.com pages read with a web fetch (sram.com shows weights for only a few items: Red crankset,
  Red chain, Red cassette).
- Other weights: SRAM's E1 weight spec sheet (SRAM press material, hosted on slowtwitch.com), and
  bike24 / bike-discount.de pages that label the weight as the manufacturer's figure. Several match
  exactly (Force RD 284, FD 156, crank 622, cassette 250; Rival RD 306, crank 801; bike24's Rival
  cassette + chain set 533 g = 285 + 248).
- `retrievedAt` 2026-12-19 for all.

## Coverage

Red, Force and Rival, current **E1** generation (Force and Rival E1 launched 2025): rear derailleurs
(`sram-axs-12`, `maxCog` 36), front derailleurs, 48/35 172.5 mm cranksets (without bottom bracket),
Flattop chains (114 links), cassettes Red 10-28, Force 10-30 / 10-36, Rival 10-30 / 10-36, all
mount `"sram-xdr"` (confirmed on sram.com).

## Left out

- **Shifters and brakes (all three groups):** SRAM sells and weighs lever + caliper as one "HRD
  Shift-Brake System" per side; no separate lever or caliper weights exist, and our schema has
  separate `shifters` / `brakes` slots. Combined figures found: Force E1 pair 720 g, Rival E1 pair
  746 g (spec sheet); Red one rear/right unit 689 g (bike24); Red pair 1378 g on sram.com's ED-RED-E1
  page looks wrong next to Force. Needs a modelling decision (see docs/HANDOFF.md).
- Red XG-1290 10-33: no claimed weight found (sram.com gives 180 g for the 10-28 only).

## To double-check

1. **`msrpEur` values are retailer-printed RRPs** (bike-discount.de, rosebikes.com), not SRAM's own
   (SRAM shows USD only, even on the German site). Each source note says so. This deviates from
   `data/README.md` ("official euro RRP"): keep or remove is the owner's call.
2. Seven weights rely on the spec sheet hosted on slowtwitch.com (Force/Rival 10-30 and 10-36
   cassettes; Rival crankset, chain, FD, RD).
3. Force 10-36: 304 g (SRAM sheet) kept; a bike-discount.de "top deal" page says ≈270 g, unlabelled
   and possibly the older generation.
4. Red chain: 249 g (sram.com, bike-discount.de) vs 236 g (bike24, Rose); SRAM's 249 used.
5. Derailleur weights: Force/Rival are without battery (spec sheet); unstated for Red (262 / 145 g).
6. The Rival cassette is XG-1250 (CS-XG-1250-D1, older D1 generation), used by the Rival E1 group.
7. `modelCode` missing where no code was seen: Rival RD, Force FD, Force chain.

## Rotor mount of the HRD shift-brake systems (checked 2026-12-19)

`integratedBrakes.rotorMount` stays **unset** on `sram-force-axs-e1-hrd-shift-brake-system` and
`sram-rival-axs-e1-hrd-shift-brake-system`. sram.com (ED-FRC-E1, ED-RIV-E1) gives only "Rotor type
recommended: Paceline", and Paceline exists in both mounts: RT-PLN-A1 is 6-bolt, RT-PLN-A2 is
Center Lock (sram.com model pages). The systems are sold and weighed without rotors (spec sheet),
and retailers sell them both bare and bundled with Center Lock Paceline X rotors: no default mount.
