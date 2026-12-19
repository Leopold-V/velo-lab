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
- Ultegra C50 internal width given as 21 and 22 mm on the same page, so left out.
- RS171 tubeless not stated (page says "Clincher", "requires rim tape"): field left out.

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
