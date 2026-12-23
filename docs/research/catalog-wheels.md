# Catalog research: wheelsets (`data/catalog/wheels.json`)

Retrieved 2026-12-19. 17 entries. Weight = front + rear wheel, no tires/cassette/rotors/axles
(Roval weights include 15 g tubeless tape + valve as Roval states them).

## Entries

| id                                       | weight (g) | msrpEur               | hookless | sources                                                                                                                                           |
| ---------------------------------------- | ---------- | --------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| shimano-wh-rs171                         | 1995       | 232.90 (retailer RRP) | —        | bike.shimano.com (rear 1098 g), bike24.com (front 897 g, "manufacturer's specs"), merlincycles.com (1995 g pair cross-check), rosebikes.com (RRP) |
| shimano-wh-rs370-tl                      | 1980       | —                     | —        | bike.shimano.com (specs), bike24.com (890 + 1090 g manufacturer's specs)                                                                          |
| shimano-wh-r8170-c36-tl                  | 1488       | — (USD only)          | false    | ride.shimano.com, bike.shimano.com                                                                                                                |
| shimano-wh-r8170-c50-tl                  | 1570       | — (USD only)          | false    | ride.shimano.com                                                                                                                                  |
| shimano-wh-r9270-c50-tl                  | 1461       | —                     | —        | bike.shimano.com (specs), bike24.com (weight, manufacturer's specs)                                                                               |
| zipp-303-s (WH-303-STLD-A1, XDR)         | 1530       | — (USD only)          | true     | sram.com                                                                                                                                          |
| zipp-303-firecrest (WH-303-FTLD-A1, XDR) | 1408       | — (USD only)          | true     | sram.com                                                                                                                                          |
| hunt-44-46-aerodynamicist-carbon-disc    | 1346       | — (GBP only)          | false    | huntbikewheels.com                                                                                                                                |
| dt-swiss-arc-1400-dicut-55               | 1559       | —                     | false    | dtswiss.com                                                                                                                                       |
| dt-swiss-erc-1400-dicut-45               | 1528       | —                     | false    | dtswiss.com                                                                                                                                       |
| fulcrum-wind-42                          | 1510       | 1415                  | —        | fulcrumwheels.com                                                                                                                                 |
| fulcrum-soniq-al                         | 1895       | 399                   | —        | fulcrumwheels.com                                                                                                                                 |
| fulcrum-racing-4 (rim, QR)               | 1725       | 439                   | —        | fulcrumwheels.com                                                                                                                                 |
| mavic-cosmic-sl-45-disc                  | 1575       | 1299                  | false    | mavic.com (en-int)                                                                                                                                |
| mavic-ksyrium-sl (rim, QR)               | 1480       | 699                   | false    | mavic.com (en-int)                                                                                                                                |
| roval-alpinist-clx-ii                    | 1265       | —                     | false    | specialized.com                                                                                                                                   |
| roval-rapide-clx-ii                      | 1520       | —                     | false    | specialized.com                                                                                                                                   |

Exact URLs and what each backs are in each entry's `sources[].note`.

## Left out and why

- DT Swiss P 1800 / E 1800 (OEM): dtswiss.com gives only "from 1590 g" / "from 1627 g" with no
  variant, axle or rotor data; bike-components page has no weight.
- Fulcrum Racing 600/900 DB, Racing Zero (disc and rim): no longer on fulcrumwheels.com (only
  news pages); replaced by Soniq AL (OEM-level alloy) and Racing 4 (rim brake).
- Zipp 303 SW: gravel-oriented (30–55c); current 303 S "B" generation page did not load.
- ARC 1400 DICUT 50: current (3rd) generation has 38/55/65/85 mm only; 55 used.
- Shimano bike.shimano.com en-EU pages return no spec table; ride.shimano.com (Shimano US store)
  and retailers quoting Shimano specs were used instead.

## Uncertainties to double-check

- RS171 / RS370 weights: Shimano official only for RS171 rear; fronts and RS370 come from
  bike24 "manufacturer's specs". Rose lists different RS171 values (2055 g).
- RS171 msrpEur 232.90 is the RRP shown by Rose, not a Shimano price page.
- Zipp weights are for the XDR body, so entries are the XDR version (HG road = alternative).
- Hunt front axle: page lists only "9x100mm Thru-Axle, QR 9x100" for the front (adapters chosen
  after checkout); 12x100 assumed as the base (older model page listed 12x100).
- Hunt tire range 25–35 = "recommended"; 25–50 is "also safe".
- `campagnolo-fw` alternative for Zipp 303 Firecrest, Mavic Ksyrium SL, Fulcrum Racing 4 is
  inferred: sources only say "Campagnolo"/"Campy" (classic body assumed, not N3W).
- Fulcrum "HG" mapped to `shimano-hg-11`; Fulcrum's 25–69 mm "tyre width" on disc wheels left
  out (ETRTO compatibility, not a recommendation). Fulcrum rotor mount ("AFS") not stated as
  Center Lock, so left out. Racing 4 rear "QR" mapped to qr-130 (spacing not stated).
- Ultegra C50 internal width: ride.shimano.com says 21 and 22 mm; Shimano's own spec tables
  (productinfo.shimano.com, front and rear) say 21 mm → filled 2026-12-19 with 21.
- RS171 tubeless: Shimano's spec table gives tire type "Clincher" only → `tubelessReady: false` (2026-12-19).

## Shimano 12-speed road cassettes on HG 11-speed freehubs

- Shimano (ride.shimano.com, WH-R8170 C36/C50): HG freehub "compatible with both 11- and
  12-speed road cassettes".
- Shimano WH-RS171 rear spec: spline "HG spline L (ROAD 12/11-speed)"; bike24 lists RS370
  as "HG L (Shimano 11/12s Road)". These four entries list both `shimano-hg-11` and
  `shimano-hg-l2-12`.
- Shimano Dura-Ace WH-R9270 rear: "Compatible only with Shimano road 12-speed cassette
  sprockets" → `shimano-hg-l2-12` only.
- DT Swiss, Roval, Mavic, Zipp, Fulcrum, Hunt pages say nothing about Shimano 12-speed; their
  bodies are listed as 11-speed HG road only (`shimano-hg-11`). If Shimano confirms 12s road
  cassettes fit any standard HG 11s road body, the freehub rule should handle that in code or
  these entries need `shimano-hg-l2-12` added.

## Compatibility gaps filled 2026-12-19

Why: missing optional fields make swap checks answer "unknown" ("le catalogue ne précise pas…").

| id                      | field → value                                       | source                                                                              |
| ----------------------- | --------------------------------------------------- | ----------------------------------------------------------------------------------- |
| shimano-wh-rs171        | hookless false, tubelessReady false                 | productinfo.shimano.com (WH-RS171-CL-R12-700C: "622 x 19C", tire type "Clincher")   |
| shimano-wh-rs370-tl     | hookless false                                      | productinfo.shimano.com (WH-RS370-TL-F12: "622 x 19C")                              |
| shimano-wh-r8170-c36-tl | recommendedTireWidthMm 25–32                        | productinfo.shimano.com (WH-R8170-C36-TL-R: "Recommended size 25-622 - 32-622")     |
| shimano-wh-r8170-c50-tl | rimInternalWidthMm 21, recommendedTireWidthMm 25–32 | productinfo.shimano.com (C50-TL-F and -R)                                           |
| shimano-wh-r9270-c50-tl | hookless false                                      | productinfo.shimano.com (WH-R9270-C50-TL-R: "622 x 21C")                            |
| roval-alpinist-clx-ii   | recommendedTireWidthMm 24–38                        | specialized.com ("Tire Size: 24mm - 38mm"), support.specialized.com                 |
| fulcrum-wind-42         | hookless false                                      | cyclingnews.com launch article ("hooked bead profile"), mantel.com ("Not Hookless") |
| fulcrum-racing-4        | hookless false, tubelessReady false                 | fulcrumwheels.com ("ETRTO 17C", tyre type "Clincher")                               |

Reading Shimano/Fulcrum ETRTO sizes: "19C", "21C", "23TC", "17C" = crochet (hooked) bead; hookless
rims are "TSS". Cross-check: BikeRadar on the WH-R9370 (listed "23TC"): Shimano "stuck with
traditional hooked or 'tubeless crochet' rims".

**Could not confirm (left unset):**

- zipp-303-s, zipp-303-firecrest — tire range: sram.com gives no recommended range (303 S:
  "optimized for … a 28mm tire but capable of handling gravel tires up to 50mm"; Firecrest: none);
  Zipp's hookless minimums live in an embedded chart that does not load.
- dt-swiss-arc-1400-dicut-55 — tire range: only marketing text "ideally supports wide tires (28 to
  30 mm)", while the ERC page with the same 22 mm rim says "up to 32 mm"; no spec range.
- dt-swiss-erc-1400-dicut-45 — tire range: only "tires of up to 32 mm width", no minimum.
- mavic-cosmic-sl-45-disc — tire range: mavic.com says "starting at 28 mm"; retailer (Condor) lists
  min 28 / max 64 mm, which is a compatibility extreme, not a recommendation.
- fulcrum-wind-42, fulcrum-soniq-al — tire range: fulcrumwheels.com gives "from 25 mm to 69 mm"
  (compatibility extremes). Fulcrum's 28–30 mm road recommendation appears only in press coverage.
- fulcrum-wind-42, fulcrum-soniq-al — rotorMount: Fulcrum lists "AFS™" (Axial Fixing System) and
  never calls it Center Lock; Galfer sells adapters "not compatible with Fulcrum AFS System", so
  AFS ≠ Center Lock is not settled. Retailers' "Centerlock" labels not used.
- fulcrum-soniq-al — hookless: only a retailer field (mantel.com "Not Hookless"), maker silent.
- Discrepancy noted, not changed: WH-RS370-TL recommended tires are "28-40C" on bike.shimano.com
  (catalog value) but "28-622 - 45-622" in Shimano's productinfo table.

## Added 2026-12-23: Elitewheels Marvel 50D and 50D II

From elite-wheels.com. Two generations with different weights (1692 g / 1500 g) and rims (17 / 23 mm
internal). One entry per freehub (XDR, HG), because the body is chosen when ordering. No euro price
published, so none given. The 50D page does not say whether the rim is hooked: left out.
