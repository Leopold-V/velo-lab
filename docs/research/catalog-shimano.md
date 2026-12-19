# Catalog research — Shimano road drivetrain

> Researched 2026-12-19 by a research agent. Data: `data/catalog/drivetrain-shimano.json` (43 entries).
> Each entry's own `sources` hold the exact URL and what it backs; this note records the method,
> what was left out, and what to double-check.

## Method

- Every weight was read from Shimano's own spec tables on productinfo.shimano.com (opened in a
  browser; each table has an "Average weight (g)" row). Each entry's source URL is that table page.
  Some entries add a bike.shimano.com page for the speed count or the freehub statement.
- No retailer data. **No `msrpEur`**: Shimano's EU pages show no RRP, and currencies are not converted.

## Coverage

- 12-speed: Dura-Ace R9250 / R9200, Ultegra R8150 / R8100, 105 R7150 (Di2) and R7120 / R7100
  (mechanical): rear and front derailleurs, Di2 hydraulic levers (pairs), disc calipers (pairs),
  cranksets (170 mm), chains CN-M9100/M8100/M7100, cassettes R9200 11-30/11-34, R8101 11-30/11-34,
  R7101 11-34, HG710-12 11-36.
- 11-speed: 105 R7000 and Ultegra R8000 (rim brake): RD SS/GS, FD, cassettes 11-28/11-32, chains
  HG601/HG701, levers (pairs), R7000 calipers (pair), FC-R7000.

## Left out

- FC-R8000 crankset and BR-R8000 rim calipers: no longer in Shimano's current tables, so no weight.
- Original CS-R8100-12 / CS-R7100-12: Shimano now lists only CS-R8101-12 / CS-R7101-12, so those
  codes are used. Photos may show "R8100"/"R7100" engraved → add aliases in catalog matching.
- There is no "105 11-36" code: the 11-36 is CS-HG710-12, listed by Shimano under the 105 R7100 group.

## To double-check

1. Disc caliper pairs are single caliper ×2 (Shimano gives one average weight per caliper, 97/123/123 g).
2. Rim lever pairs (ST-R7000, ST-R8000) are left + right summed (251+249, 220+218 g). ST-R7120 and
   the Di2 levers are stated "/pair" by Shimano. Unknown whether hydraulic hoses are included.
3. Crank weights are for 170 mm (the only length Shimano weighs); `crankLengthMm` is 170.
4. ~~`rotorMount` omitted on disc brakes~~ → filled 2026-12-19, see below.
5. Chains are named by code only (the chain table doesn't link them to a road group).
6. Front derailleurs are braze-on (-F) versions; band-clamp versions weigh more (R7000-B / R7100-B
   111 g, R8000-B 106 g).

## Finding: 12-speed road cassettes and freehubs

- Spec table: CS-R9200-12, CS-R8101-12, CS-R7101-12, CS-HG710-12 are ticked "HG spline L2 (ROAD
  12-speed dedicated)", not "HG spline L (ROAD 12/11-speed)".
- Product pages: CS-R8101-12, CS-R7101-12, CS-HG710-12 each say "Compatible with new 12-speed and
  road 11-speed FREEHUB body"; CS-R7101 also "compatible with both SHIMANO 11-speed and 12-speed
  FREEHUB bodies".
- Shimano's freehub guide: Dura-Ace 12s cassettes are backwards compatible with HG freehubs that
  accept 11/12s; the HG L2 freehub body accepts Dura-Ace 12s cassettes only.
- **Modelled (updated by PR "fix: Shimano HG L2 freehub compatibility"):** 12s road cassettes keep
  `mount: "shimano-hg-11"` and add `alsoFits: ["shimano-hg-l2-12"]`; 11s cassettes fit the HG road
  body only. Shimano wheels with an HG L road body (WH-RS171, WH-RS370, WH-R8170 C36/C50) list
  `["shimano-hg-11"]`; Dura-Ace WH-R9270 (HG L2, "compatible only with Shimano road 12-speed
  cassette sprockets") lists `["shimano-hg-l2-12"]`. The freehub guide's "Dura-Ace only" wording
  predates the R8101/R7101 revisions, whose own pages state they fit the new 12-speed body.
- No spacer listed for 12s road cassettes; 11s CS-HG800/HG700 need a 1.85 mm spacer on HG L freehubs.

## Rotor mount of the disc calipers (added 2026-12-19)

`rotorMount: "centerlock"` on BR-R9270, BR-R8170, BR-R7170, as the mount of Shimano's
**recommended** rotors (the calipers themselves also work with 6-bolt rotors: compatibility chart
C-461 lists 6-bolt SM-RT86/RT66/RT56/RT26 too, so this is "specified for", not "only fits"):

- productinfo.shimano.com/en/spec/road-brake-hydraulic-disc-brake, row "Recommended disc brake
  rotor": R9270 → RT-MT900, RT-CL900; R8170 → RT-MT800, RT-CL800; R7170 → RT-CL700, SM-RT64.
- productinfo.shimano.com/en/spec/general-rotor-center-lock lists RT-CL900, RT-CL800, RT-CL700,
  SM-RT64 under "Rotor (CENTER LOCK)". RT-MT900/RT-MT800 are no longer in the current rotor tables;
  Shimano's dealer site (dealers.bike.shimano.com) lists both as Centerlock rotors.
