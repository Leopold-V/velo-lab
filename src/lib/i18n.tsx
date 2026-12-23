"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react";

/**
 * Lightweight i18n: one typed dictionary, French by default (the rider judges bike
 * hardware in French), toggle persisted in localStorage. Catalog brand/model names are
 * never translated. Templates use {name} placeholders.
 */

export type Locale = "fr" | "en";
export const LOCALE_STORAGE_KEY = "velo-lab:locale";

const en = {
  "nav.garage": "Garage",
  "nav.catalog": "Catalog",
  "nav.compare": "Compare",
  "nav.addBike": "Add my bike",
  "nav.addBikeShort": "My bike",
  "nav.resetGarage": "Reset garage",
  "nav.dailyDriver": "Daily Driver",
  "nav.road": "Road",
  "nav.main": "Main",
  "garage.eyebrow": "My garage / 01",
  "garage.myBike": "My bike",
  "garage.chipPhoto": "Your photo",
  "garage.chipSaved": "Saved on this device",
  "garage.chipDisc": "Disc",
  "garage.chipSpeeds": "12-speed",
  "garage.chipAxle": "12 × 142 mm",
  "garage.dragHint": "Drag a marker if it is not on the right part.",
  "garage.resetMarkers": "Reset marker positions",
  "garage.identified": "{count} parts identified from the catalog",
  "garage.unknownExcluded": "{count} unknown, excluded from totals",
  "garage.valuePricedOnly": "bike value covers priced parts only",
  "group.drivetrain": "Drivetrain",
  "group.wheels": "Wheels",
  "group.cockpit": "Cockpit",
  "slot.wheelset": "Wheelset",
  "slot.tires": "Tires (pair)",
  "slot.cassette": "Cassette",
  "slot.chain": "Chain",
  "slot.crankset": "Crankset",
  "slot.rearDerailleur": "Rear derailleur",
  "slot.frontDerailleur": "Front derailleur",
  "slot.shifters": "Shifters",
  "slot.brakes": "Brakes",
  "slot.handlebar": "Handlebar",
  "slot.stem": "Stem",
  "slot.seatpost": "Seatpost",
  "slot.saddle": "Saddle",
  "slot.pedals": "Pedals (pair)",
  "part.unknown": "Unknown",
  "part.includedInSystem": "Brakes included with the levers",
  "part.includedWeight": "incl.",
  "swap.eyebrow": "Swap",
  "swap.close": "Close swap panel",
  "swap.sortLabel": "Sort alternatives",
  "swap.sortPerGram": "€ per gram saved",
  "swap.sortLightest": "Lightest",
  "swap.sortCheapest": "Cheapest",
  "swap.none": "No catalog alternative for this slot yet.",
  "swap.explainCurrent":
    "Currently: {part}. Pick an alternative to preview the weight and cost change.",
  "swap.explainUnknown":
    "This part is not identified yet, so alternatives are shown without a weight delta.",
  "swap.preview": "Preview on my bike",
  "swap.whereToBuy": "Where to buy",
  "swap.alternatives": "Swap alternatives",
  "swap.perGramSaved": "{price} per gram saved",
  "explain.label": "Why it fits or not",
  "explain.details": "Details ({count})",
  "explain.extraTitle": "You'll also need",
  "explain.speeds.match": "Same speed count as the rest of your drivetrain ({speeds}-speed).",
  "explain.freehub.supported.wheels":
    "These wheels' freehub takes your {mount} cassette, so it carries over as is.",
  "explain.freehub.supported.cassette": "{mount} cassette: it fits your wheels' freehub as is.",
  "explain.capacity.ok":
    "{largestCog}-tooth largest cog, with a rear derailleur rated to {maxCog}: it works.",
  "explain.shifting.match": "Same shifting system across shifters and derailleurs ({system}).",
  "explain.brakeType.match": "Same braking as your bike: {brakeType}.",
  "explain.rotorMount.match":
    "Hubs and rotors share the same mount ({rotorMount}): nothing to adapt.",
  "explain.axle.front.match": "Same front axle as your fork ({axle}).",
  "explain.axle.rear.match": "Same rear axle as your frame ({axle}).",
  "explain.axles.match": "Same axles as your bike: {front} at the front, {rear} at the rear.",
  "explain.carryOver.wheels":
    "Same axles as your bike ({rear} at the rear) and a {mount} freehub, so your cassette carries over.",
  "explain.carryOver.wheelsRotors":
    "Same axles as your bike ({rear} at the rear) and a {mount} freehub, so your cassette and rotors carry over.",
  "explain.clearance.ok": "{width} tires, and your frame clears up to {max}.",
  "explain.tireRim.ok": "{width} tires, within the rim's recommended {range}.",
  "explain.freehub.swapNeeded.wheels":
    "Your {mount} cassette needs a different freehub body on these wheels: it exists as an option, bought separately.",
  "explain.freehub.swapNeeded.cassette":
    "{mount} cassette: your wheels need a different freehub body, available as an option and bought separately.",
  "explain.rotorMount.adapterNeeded":
    "Center Lock hubs with 6-bolt rotors: you need Center Lock to 6-bolt adapters.",
  "explain.rotorMount.rotorsNeeded": "6-bolt hubs with Center Lock rotors: you need 6-bolt rotors.",
  "explain.tireRim.narrower":
    "{width} tires are narrower than the rim's recommended {range}: they fit, but it's not ideal.",
  "explain.tireRim.wider":
    "{width} tires are wider than the rim's recommended {range}: they fit, but it's not ideal.",
  "explain.fallback.warning": "It fits with a caveat: check this point before you buy.",
  "explain.speeds.mismatch":
    "A {speeds}-speed part on a {otherSpeeds}-speed drivetrain: it won't shift properly.",
  "explain.freehub.unsupported.wheels":
    "These wheels' freehub doesn't take your {mount} cassette, and the catalog lists no matching freehub body for them.",
  "explain.freehub.unsupported.cassette":
    "{mount} cassette: your wheels' freehub doesn't take it, and the catalog lists no matching freehub body for them.",
  "explain.capacity.exceeded":
    "{largestCog}-tooth largest cog, but the rear derailleur tops out at {maxCog}: it can't reach it.",
  "explain.shifting.mismatch":
    "{shifters} shifters with a {derailleur} derailleur: those systems don't work together.",
  "explain.brakeType.mismatch.wheelsFrame":
    "Wheels for {brakeType}, but your frame is built for {otherBrakeType}: they won't fit.",
  "explain.brakeType.mismatch.wheelsBrakes":
    "Wheels for {brakeType}, but yours are {otherBrakeType}: they can't brake on these wheels.",
  "explain.brakeType.mismatch.brakesFrame":
    "These are {brakeType}, but your frame is built for {otherBrakeType}: they won't mount.",
  "explain.brakeType.mismatch.brakesWheels":
    "These are {brakeType}, but your wheels are built for {otherBrakeType}: they can't brake on them.",
  "explain.axle.front.mismatch":
    "These wheels take a {axle} at the front, your fork a {frameAxle}: they won't fit.",
  "explain.axle.rear.mismatch":
    "These wheels take a {axle} at the rear, your frame a {frameAxle}: they won't fit.",
  "explain.clearance.tooWide": "{width} tires, but your frame only clears {max}: they would rub.",
  "explain.tireRim.needsTubeless.wheels":
    "Hookless rims: they need tubeless-ready tires, and yours aren't.",
  "explain.tireRim.needsTubeless.tires":
    "These tires aren't tubeless-ready, and your hookless rims take tubeless-ready tires only.",
  "explain.tireRim.tooNarrowHookless":
    "{width} tires are below the hookless rim's {min} minimum: not safe to ride.",
  "explain.slotMismatch": "This part doesn't go in this slot.",
  "explain.fallback.incompatible": "Our rules say this part doesn't fit your bike.",
  "explain.unknown.frame": "Your frame's specs aren't on file yet, so we can't check {checks}.",
  "explain.unknown.unidentified":
    "Without the exact model of {part} in the catalog, we can't check {checks}.",
  "explain.unknown.data": "The catalog data doesn't say enough to check {checks}.",
  "explain.noRules":
    "We don't check compatibility for this kind of part yet: only weight and price are compared.",
  "explain.extra.freehub": "{mount} freehub body (sold separately)",
  "explain.extra.rotorAdapter": "Center Lock to 6-bolt adapters (sold separately)",
  "explain.extra.rotors6Bolt": "6-bolt rotors (sold separately)",
  "check.speeds": "the speed count",
  "check.freehub": "the freehub body",
  "check.cassette-capacity": "the rear derailleur's capacity",
  "check.shifting": "the shifting system",
  "check.brake-type": "the brake type",
  "check.rotor-mount": "the rotor mount",
  "check.front-axle": "the front axle",
  "check.rear-axle": "the rear axle",
  "check.axles": "the axles",
  "check.tire-clearance": "the frame's tire clearance",
  "check.tire-rim": "the tire and rim fit",
  "check.tubeless": "the tubeless fit",
  "check.hookless": "whether the rim is hookless",
  "check.tire-range": "the rim's recommended tire widths",
  "partRef.frame": "your frame",
  "partRef.wheelset": "your wheels",
  "partRef.tires": "your tires",
  "partRef.cassette": "your cassette",
  "partRef.chain": "your chain",
  "partRef.crankset": "your crankset",
  "partRef.rearDerailleur": "your rear derailleur",
  "partRef.frontDerailleur": "your front derailleur",
  "partRef.shifters": "your shifters",
  "partRef.brakes": "your brakes",
  "partRef.handlebar": "your handlebar",
  "partRef.stem": "your stem",
  "partRef.seatpost": "your seatpost",
  "partRef.saddle": "your saddle",
  "partRef.pedals": "your pedals",
  "std.axle.qr-100": "100 mm quick release",
  "std.axle.qr-130": "130 mm quick release",
  "std.axle.qr-135": "135 mm quick release",
  "std.axle.thru-12x100": "12 × 100 mm thru-axle",
  "std.axle.thru-15x100": "15 × 100 mm thru-axle",
  "std.axle.thru-12x142": "12 × 142 mm thru-axle",
  "std.mount.shimano-hg-10": "Shimano HG 8–10-speed",
  "std.mount.shimano-hg-11": "Shimano HG",
  "std.mount.shimano-hg-l2-12": "Shimano HG L2",
  "std.mount.sram-xdr": "SRAM XDR",
  "std.mount.campagnolo-fw": "Campagnolo",
  "std.mount.campagnolo-n3w": "Campagnolo N3W",
  "std.shifting.shimano-mech-10": "Shimano mechanical 10-speed",
  "std.shifting.shimano-mech-11": "Shimano mechanical 11-speed",
  "std.shifting.shimano-mech-12": "Shimano mechanical 12-speed",
  "std.shifting.shimano-di2-11": "Shimano Di2 11-speed",
  "std.shifting.shimano-di2-12": "Shimano Di2 12-speed",
  "std.shifting.sram-mech-10": "SRAM mechanical 10-speed",
  "std.shifting.sram-mech-11": "SRAM mechanical 11-speed",
  "std.shifting.sram-etap-11": "SRAM eTap 11-speed",
  "std.shifting.sram-axs-12": "SRAM AXS 12-speed",
  "std.shifting.campagnolo-mech-11": "Campagnolo mechanical 11-speed",
  "std.shifting.campagnolo-mech-12": "Campagnolo mechanical 12-speed",
  "std.shifting.campagnolo-eps-12": "Campagnolo EPS 12-speed",
  "std.shifting.campagnolo-wireless-12": "Campagnolo wireless 12-speed",
  "std.brakeType.disc": "disc brakes",
  "std.brakeType.rim": "rim brakes",
  "std.rotorMount.centerlock": "Center Lock",
  "std.rotorMount.6-bolt": "6-bolt",
  "fit.ok": "Fits your bike",
  "fit.notChecked": "Not checked for this kind of part",
  "fit.warning": "Fits, but {reason}",
  "fit.warningPlain": "Fits with a caveat",
  "fit.unknown": "Not confirmed · {reason}",
  "fit.unknownPlain": "Fit not confirmed",
  "fit.incompatible": "Doesn't fit · {reason}",
  "fit.incompatiblePlain": "Doesn't fit",
  "reason.speeds-mismatch": "different speed count",
  "reason.freehub-unsupported": "cassette mount not supported by this freehub",
  "reason.freehub-swap-needed": "needs a different freehub body",
  "reason.freehub-unknown": "freehub fit not confirmed",
  "reason.cassette-exceeds-derailleur-capacity": "largest cog exceeds the derailleur capacity",
  "reason.cassette-capacity-unknown": "derailleur capacity not confirmed",
  "reason.shifting-mismatch": "different shifting system",
  "reason.shifting-unknown": "shifting system not confirmed",
  "reason.brake-type-mismatch": "brake type does not match the frame",
  "reason.brake-type-unknown": "brake type not confirmed",
  "reason.rotor-mount-adapter-needed": "needs a rotor adapter",
  "reason.rotor-mount-rotors-needed": "needs new rotors",
  "reason.rotor-mount-unknown": "rotor mount not confirmed",
  "reason.front-axle-mismatch": "front axle does not match the fork",
  "reason.rear-axle-mismatch": "rear axle does not match the frame",
  "reason.front-axle-unknown": "front axle not confirmed",
  "reason.rear-axle-unknown": "rear axle not confirmed",
  "reason.tire-too-wide-for-frame": "wider than the frame clears",
  "reason.tire-clearance-unknown": "frame clearance not confirmed",
  "reason.hookless-needs-tubeless-tire": "hookless rim needs a tubeless tire",
  "reason.tire-too-narrow-for-hookless-rim": "too narrow for this hookless rim",
  "reason.tire-narrower-than-recommended": "narrower than the rim maker recommends",
  "reason.tire-wider-than-recommended": "wider than the rim maker recommends",
  "reason.tire-rim-unknown": "tire and rim fit not confirmed",
  "reason.tire-rim-range-unknown": "rim tire range not confirmed",
  "reason.tire-tubeless-unknown": "tubeless fit not confirmed",
  "reason.rim-hookless-unknown": "hookless fit not confirmed",
  "reason.speeds-unknown": "speed count not confirmed",
  "totals.weight": "Total weight",
  "totals.swapCost": "Swap cost",
  "totals.bikeValue": "Bike value",
  "totals.preview": "Preview · not saved",
  "totals.pickAlternative": "Pick an alternative",
  "totals.tapPart": "Tap a part to compare",
  "stage.bike": "Bike",
  "stage.photoAlt": "Your bike, drive side",
  "stage.drawingAlt": "Road bike, drive side",
  "marker.drag": "{label} marker, drag to move",
  "add.title": "Add my bike",
  "add.step": "Step 1 / 3",
  "add.back": "Back to garage",
  "add.heading": "One photo, drive side",
  "add.intro":
    "The drive side is what counts: chain, cassette and derailleurs facing the camera, whole bike in frame. That is where the markings we read live.",
  "add.photoPlaceholder": "Your bike photo · drive side",
  "add.choose": "Choose a photo",
  "add.chooseAnother": "Choose another photo",
  "add.noteResize":
    "Resized and stripped of location data in your browser before anything is sent.",
  "add.notePrivacy": "The photo is never stored on a server; the garage copy stays on this device.",
  "add.noteHeic": "HEIC works only if your browser can decode it; JPEG always works.",
  "add.identify": "Identify my parts",
  "add.reading": "Reading your bike…",
  "add.errorPhoto":
    "That photo could not be read. Try a JPEG or PNG of the whole bike, drive side.",
  "add.errorHeic":
    "This browser cannot decode HEIC photos. Export or share the photo as JPEG, then try again.",
  "add.errorTooLarge": "That photo is over 25 MB. Export a smaller JPEG copy and try again.",
  "add.errorPrepare": "That photo could not be prepared. Try a smaller JPEG of the whole bike.",
  "add.errorIdentify": "Identification failed. Your photo was not stored.",
  "add.errorUnreadable": "Identification returned an unreadable answer. Your photo was not stored.",
  "add.errorStorage": "This browser refused to keep the result for the next step. Try again.",
  "add.errorUnreachable": "Identification is unreachable right now. Your photo was not stored.",
  "review.title": "Add my bike",
  "review.step": "Step 2 / 3",
  "review.back": "Back to photo step",
  "review.demoTitle": "Demo mode.",
  "review.demoBody":
    "No vision model is connected yet, so these parts are simulated, not read from your photo. Matching and weights below are real catalog data.",
  "bike.pick": "Choose my bike from the list",
  "bike.title": "Is this your bike?",
  "bike.titleWhich": "Which one is your bike?",
  "bike.hint":
    "We fill in its factory parts and keep what the photo shows you changed. You check the rest.",
  "bike.none": "Another bike, or I don't know",
  "bike.showAll": "Show every version",
  "review.factoryBadge": "Factory part, please check",
  "part.factory": "factory",
  "review.toCheck": "{count} parts to check",
  "garage.chipFactory": "{count} factory parts to check",
  "review.found": "We found {count} parts",
  "review.intro": "Check each one. Tap Change if we got it wrong — your bike, your call.",
  "review.read": "read “{text}”",
  "review.noMatch": "No catalog match yet",
  "review.sure": "Sure",
  "review.likely": "Likely",
  "garage.chipRotorsCenterlock": "Center Lock rotors",
  "garage.chipRotors6Bolt": "6-bolt rotors",
  "garage.chipRotorsUnknown": "Rotors: not set",
  "review.rotorsTitle": "Rotor mount",
  "review.rotorsHint":
    "Look at the centre of a brake rotor: a splined lockring means Center Lock, six bolts mean 6-bolt. It decides which wheels fit your rotors.",
  "review.rotorsDetected": "Read from the photo ({confidence}).",
  "review.rotorsCenterlock": "Center Lock",
  "review.rotors6Bolt": "6-bolt",
  "review.rotorsUnknown": "Not sure",
  "review.notSure": "Not sure",
  "review.ambiguous": "Not sure: {first} or {second}?",
  "review.ambiguousPlain": "Not sure which one this is.",
  "review.change": "Change",
  "review.closeUp": "Close-up",
  "review.closeUpHint":
    "A close-up of the {part} markings would settle it. Pick the right one below, or go back and add a close-up.",
  "review.choose": "Choose the {part}",

  "add.mainPhoto": "Main photo — whole bike, drive side",
  "add.tipChain":
    "Chain and derailleurs facing the camera: that is the side markings are read from.",
  "add.tipLight": "Daylight if you can, whole bike in frame, nothing hiding the wheels.",
  "add.closeUpsTitle": "Close-ups (optional)",
  "add.closeUpsBody":
    "Markings too small on the whole-bike shot? Add close-ups now — cassette, derailleur, rim decals. Up to {max} photos in total.",
  "add.addCloseUps": "Add close-up photos",
  "add.removePhoto": "Remove this photo",
  "add.photoKind": "What this photo shows",
  "photoKind.whole": "Whole bike",
  "photoKind.wheels": "Wheels",
  "photoKind.drivetrain": "Drivetrain",
  "photoKind.cockpit": "Cockpit",
  "photoKind.other": "Other",
  "add.photosCount": "{count} / {max} photos",
  "review.closeUpTitle": "A close-up would settle this",
  "review.closeUpAsk":
    "Photograph the {part} up close, markings readable, drive side. We re-read just that part.",
  "review.closeUpMissing":
    "We could not spot the {part}. Photograph it up close, markings readable, drive side.",
  "review.closeUpUpload": "Add this close-up",
  "review.closeUpReading": "Reading the close-up…",
  "review.closeUpSkip": "Ignore",
  "review.closeUpDone": "Close-up read: the {part} is updated.",
  "review.closeUpFailed": "That close-up could not be read. Try again, or pick the part below.",
  "review.closeUpLimit": "Photo limit reached ({max}). Pick the part below instead.",
  "review.fromCloseUp": "read from a close-up",

  "review.manual": "Enter by hand",
  "review.manualTitle": "Enter the {part} by hand",
  "review.manualSearch": "Search the catalog (brand, model, code)",
  "review.manualSearchPlaceholder": "e.g. Ultegra, XG-1270, 303 S…",
  "review.manualNoResults": "Nothing in the catalog for this search.",
  "review.manualFreeText": "Not in the catalog? Enter it as-is — weight stays unknown.",
  "review.manualBrand": "Brand",
  "review.manualModel": "Model",
  "review.manualSave": "Use this part",
  "review.manualBadge": "Entered by hand",
  "review.manualWeightUnknown": "weight unknown, excluded from totals",
  "review.addPart": "Add a part by hand",
  "part.manualBadge": "manual entry",
  "review.confirm": "Looks right — open my garage",
  "review.saveError": "This browser refused to save your bike (storage full or private mode).",
  "review.savedWithoutPhoto": "Bike saved without its photo: browser storage is full.",

  "catalog.eyebrow": "Catalog",
  "catalog.title": "Parts catalog",
  "catalog.intro":
    "{count} road parts, weights and list prices from sourced catalog data. Pick up to 3 parts of one slot to compare them.",
  "catalog.search": "Search brand, model, code",
  "catalog.searchPlaceholder": "e.g. Ultegra, XG-1270, 303 S…",
  "catalog.allCategories": "All",
  "catalog.allBrands": "All brands",
  "catalog.brand": "Brand",
  "catalog.sort": "Sort",
  "catalog.sortLightest": "Lightest",
  "catalog.sortHeaviest": "Heaviest",
  "catalog.sortCheapest": "Cheapest",
  "catalog.sortPriciest": "Priciest",
  "catalog.sortBrand": "Brand A–Z",
  "catalog.results": "{count} parts",
  "catalog.none": "No part matches these filters.",
  "catalog.priceUnknown": "price not in catalog",
  "catalog.source": "Source",
  "catalog.compareAdd": "Compare",
  "catalog.compareRemove": "Remove from comparison",
  "catalog.compareBar": "{count} selected",
  "catalog.compareGo": "Compare these parts",
  "catalog.compareSameSlot": "Comparison is within one slot: picking this starts a new selection.",
  "catalog.fitSaved": "Checked against your saved bike",
  "catalog.fitDemo": "Checked against the demo bike — add yours for your own fit",
  "compare.eyebrow": "Compare",
  "compare.title": "Compare parts",
  "compare.intro":
    "Same slot, side by side. € per gram is against the heaviest part here, only when both prices are in the catalog.",
  "compare.empty": "Pick 2 or 3 parts of the same slot in the catalog, or search below.",
  "compare.add": "Add a part",
  "compare.remove": "Remove",
  "compare.weight": "Weight",
  "compare.price": "List price",
  "compare.perGram": "€ / g saved vs heaviest",
  "compare.fit": "Fit on your bike",
  "compare.lightest": "Lightest",
  "compare.cheapest": "Cheapest",
  "compare.bestPerGram": "Best €/g",
  "compare.backCatalog": "Back to catalog",
  "spec.brakeType": "Brake type",
  "spec.rotorMount": "Rotor mount",
  "spec.frontAxle": "Front axle",
  "spec.rearAxle": "Rear axle",
  "spec.freehubBodies": "Freehub",
  "spec.alternativeFreehubBodies": "Freehub options",
  "spec.rimInternalWidthMm": "Rim internal width",
  "spec.recommendedTireWidthMm": "Recommended tire width",
  "spec.hookless": "Hookless",
  "spec.tubelessReady": "Tubeless ready",
  "spec.widthMm": "Width",
  "spec.speeds": "Speeds",
  "spec.mount": "Cassette mount",
  "spec.alsoFits": "Also fits",
  "spec.smallestCog": "Smallest cog",
  "spec.largestCog": "Largest cog",
  "spec.chainrings": "Chainrings",
  "spec.crankLengthMm": "Crank length",
  "spec.shiftingSystem": "Shifting system",
  "spec.maxCog": "Max cog",
  "spec.yes": "Yes",
  "spec.no": "No",
  "error.title": "This page hit a problem",
  "error.body": "Nothing was stored on a server. Reload to try again, or go back to your garage.",
  "error.reload": "Reload",
  "error.back": "Back to garage",
} as const;

export type MessageKey = keyof typeof en;

const fr: Record<MessageKey, string> = {
  "nav.garage": "Garage",
  "nav.catalog": "Catalogue",
  "nav.compare": "Comparer",
  "nav.addBike": "Ajouter mon vélo",
  "nav.addBikeShort": "Mon vélo",
  "nav.resetGarage": "Réinitialiser le garage",
  "nav.dailyDriver": "Vélo du quotidien",
  "nav.road": "Route",
  "nav.main": "Navigation principale",
  "garage.eyebrow": "Mon garage / 01",
  "garage.myBike": "Mon vélo",
  "garage.chipPhoto": "Votre photo",
  "garage.chipSaved": "Enregistré sur cet appareil",
  "garage.chipDisc": "Disque",
  "garage.chipSpeeds": "12 vitesses",
  "garage.chipAxle": "12 × 142 mm",
  "garage.dragHint": "Déplacez un repère s'il n'est pas sur la bonne pièce.",
  "garage.resetMarkers": "Réinitialiser les repères",
  "garage.identified": "{count} pièces identifiées dans le catalogue",
  "garage.unknownExcluded": "{count} inconnues, exclues des totaux",
  "garage.valuePricedOnly": "la valeur ne couvre que les pièces avec prix",
  "group.drivetrain": "Transmission",
  "group.wheels": "Roues",
  "group.cockpit": "Poste de pilotage",
  "slot.wheelset": "Paire de roues",
  "slot.tires": "Pneus (paire)",
  "slot.cassette": "Cassette",
  "slot.chain": "Chaîne",
  "slot.crankset": "Pédalier",
  "slot.rearDerailleur": "Dérailleur arrière",
  "slot.frontDerailleur": "Dérailleur avant",
  "slot.shifters": "Manettes",
  "slot.brakes": "Freins",
  "slot.handlebar": "Cintre",
  "slot.stem": "Potence",
  "slot.seatpost": "Tige de selle",
  "slot.saddle": "Selle",
  "slot.pedals": "Pédales (paire)",
  "part.unknown": "Inconnu",
  "part.includedInSystem": "Freins inclus avec les leviers",
  "part.includedWeight": "inclus",
  "swap.eyebrow": "Remplacement",
  "swap.close": "Fermer le panneau de remplacement",
  "swap.sortLabel": "Trier les alternatives",
  "swap.sortPerGram": "€ par gramme gagné",
  "swap.sortLightest": "Plus léger",
  "swap.sortCheapest": "Moins cher",
  "swap.none": "Pas encore d'alternative au catalogue pour cette pièce.",
  "swap.explainCurrent":
    "Actuellement : {part}. Choisissez une alternative pour voir le changement de poids et de coût.",
  "swap.explainUnknown":
    "Cette pièce n'est pas encore identifiée, les alternatives sont donc affichées sans écart de poids.",
  "swap.preview": "Aperçu sur mon vélo",
  "swap.whereToBuy": "Où l'acheter",
  "swap.alternatives": "Alternatives de remplacement",
  "swap.perGramSaved": "{price} par gramme gagné",
  "explain.label": "Pourquoi ça passe ou non",
  "explain.details": "Détails ({count})",
  "explain.extraTitle": "À prévoir en plus",
  "explain.speeds.match":
    "Même nombre de vitesses que le reste de votre transmission ({speeds} vitesses).",
  "explain.freehub.supported.wheels":
    "Le corps de roue libre de ces roues accepte votre cassette {mount} : elle se remonte telle quelle.",
  "explain.freehub.supported.cassette":
    "Cassette {mount} : elle se monte telle quelle sur le corps de roue libre de vos roues.",
  "explain.capacity.ok":
    "Grand pignon de {largestCog} dents, dérailleur arrière prévu jusqu'à {maxCog} dents : ça passe.",
  "explain.shifting.match":
    "Même système de vitesses pour les leviers et les dérailleurs ({system}).",
  "explain.brakeType.match": "Même freinage que votre vélo : {brakeType}.",
  "explain.rotorMount.match": "Moyeux et disques au même standard ({rotorMount}) : rien à adapter.",
  "explain.axle.front.match": "Même axe avant que votre fourche ({axle}).",
  "explain.axle.rear.match": "Même axe arrière que votre cadre ({axle}).",
  "explain.axles.match": "Mêmes axes que votre vélo : {front} à l'avant, {rear} à l'arrière.",
  "explain.carryOver.wheels":
    "Mêmes axes que votre vélo ({rear} à l'arrière) et corps de roue libre {mount} : votre cassette se remonte telle quelle.",
  "explain.carryOver.wheelsRotors":
    "Mêmes axes que votre vélo ({rear} à l'arrière) et corps de roue libre {mount} : votre cassette et vos disques se remontent tels quels.",
  "explain.clearance.ok": "Pneus de {width} : votre cadre accepte jusqu'à {max}.",
  "explain.tireRim.ok": "Pneus de {width}, dans la plage conseillée pour la jante ({range}).",
  "explain.freehub.swapNeeded.wheels":
    "Votre cassette {mount} demande un autre corps de roue libre sur ces roues : il existe en option, à acheter en plus.",
  "explain.freehub.swapNeeded.cassette":
    "Cassette {mount} : vos roues demandent un autre corps de roue libre, disponible en option et à acheter en plus.",
  "explain.rotorMount.adapterNeeded":
    "Moyeux Center Lock et disques 6 trous : il faut des adaptateurs Center Lock vers 6 trous.",
  "explain.rotorMount.rotorsNeeded":
    "Moyeux 6 trous et disques Center Lock : il faut des disques 6 trous.",
  "explain.tireRim.narrower":
    "Pneus de {width}, plus étroits que la plage conseillée pour la jante ({range}) : ça se monte, mais ce n'est pas l'idéal.",
  "explain.tireRim.wider":
    "Pneus de {width}, plus larges que la plage conseillée pour la jante ({range}) : ça se monte, mais ce n'est pas l'idéal.",
  "explain.fallback.warning": "Ça passe avec une réserve : vérifiez ce point avant d'acheter.",
  "explain.speeds.mismatch":
    "Pièce {speeds} vitesses sur une transmission {otherSpeeds} vitesses : le passage des vitesses ne fonctionnera pas.",
  "explain.freehub.unsupported.wheels":
    "Le corps de roue libre de ces roues n'accepte pas votre cassette {mount}, et le catalogue ne leur connaît pas de corps adapté.",
  "explain.freehub.unsupported.cassette":
    "Cassette {mount} : le corps de roue libre de vos roues ne l'accepte pas, et le catalogue ne leur connaît pas de corps adapté.",
  "explain.capacity.exceeded":
    "Grand pignon de {largestCog} dents, mais le dérailleur arrière est limité à {maxCog} : il ne pourra pas monter dessus.",
  "explain.shifting.mismatch":
    "Leviers {shifters} et dérailleur {derailleur} : ces systèmes ne fonctionnent pas ensemble.",
  "explain.brakeType.mismatch.wheelsFrame":
    "Roues pour {brakeType}, alors que votre cadre est prévu pour {otherBrakeType} : elles ne s'y montent pas.",
  "explain.brakeType.mismatch.wheelsBrakes":
    "Roues pour {brakeType}, alors que vous avez des {otherBrakeType} : ils ne pourront pas freiner dessus.",
  "explain.brakeType.mismatch.brakesFrame":
    "Ce sont des {brakeType}, alors que votre cadre est prévu pour {otherBrakeType} : ils ne s'y montent pas.",
  "explain.brakeType.mismatch.brakesWheels":
    "Ce sont des {brakeType}, alors que vos roues sont prévues pour {otherBrakeType} : ils ne pourront pas freiner dessus.",
  "explain.axle.front.mismatch":
    "Ces roues ont un {axle} à l'avant, votre fourche un {frameAxle} : elles ne s'y montent pas.",
  "explain.axle.rear.mismatch":
    "Ces roues ont un {axle} à l'arrière, votre cadre un {frameAxle} : elles ne s'y montent pas.",
  "explain.clearance.tooWide":
    "Pneus de {width}, mais votre cadre n'accepte que {max} : ils frotteraient.",
  "explain.tireRim.needsTubeless.wheels":
    "Jantes hookless : il faut des pneus tubeless-ready, et les vôtres ne le sont pas.",
  "explain.tireRim.needsTubeless.tires":
    "Ces pneus ne sont pas tubeless-ready, et vos jantes hookless n'acceptent que des pneus tubeless-ready.",
  "explain.tireRim.tooNarrowHookless":
    "Pneus de {width}, sous le minimum de {min} de la jante hookless : à ne pas monter, ce n'est pas sûr.",
  "explain.slotMismatch": "Cette pièce ne va pas à cet emplacement.",
  "explain.fallback.incompatible": "D'après nos règles, cette pièce ne convient pas à votre vélo.",
  "explain.unknown.frame":
    "Les cotes de votre cadre ne sont pas encore renseignées : impossible de vérifier {checks}.",
  "explain.unknown.unidentified":
    "Sans la référence exacte de {part} dans le catalogue, impossible de vérifier {checks}.",
  "explain.unknown.data": "Le catalogue ne précise pas tout ce qu'il faut pour vérifier {checks}.",
  "explain.noRules":
    "Pas de règle de compatibilité pour ce type de pièce pour l'instant : seuls le poids et le prix sont comparés.",
  "explain.extra.freehub": "Corps de roue libre {mount} (vendu séparément)",
  "explain.extra.rotorAdapter": "Adaptateurs Center Lock vers 6 trous (vendus séparément)",
  "explain.extra.rotors6Bolt": "Disques 6 trous (vendus séparément)",
  "check.speeds": "le nombre de vitesses",
  "check.freehub": "le corps de roue libre",
  "check.cassette-capacity": "la capacité du dérailleur arrière",
  "check.shifting": "le système de vitesses",
  "check.brake-type": "le type de frein",
  "check.rotor-mount": "le montage des disques",
  "check.front-axle": "l'axe avant",
  "check.rear-axle": "l'axe arrière",
  "check.axles": "les axes",
  "check.tire-clearance": "le passage de pneu du cadre",
  "check.tire-rim": "la compatibilité pneu/jante",
  "check.tubeless": "la compatibilité tubeless",
  "check.hookless": "le type de jante (hookless ou non)",
  "check.tire-range": "la plage de pneus conseillée pour la jante",
  "partRef.frame": "votre cadre",
  "partRef.wheelset": "vos roues",
  "partRef.tires": "vos pneus",
  "partRef.cassette": "votre cassette",
  "partRef.chain": "votre chaîne",
  "partRef.crankset": "votre pédalier",
  "partRef.rearDerailleur": "votre dérailleur arrière",
  "partRef.frontDerailleur": "votre dérailleur avant",
  "partRef.shifters": "vos leviers",
  "partRef.brakes": "vos freins",
  "partRef.handlebar": "votre cintre",
  "partRef.stem": "votre potence",
  "partRef.seatpost": "votre tige de selle",
  "partRef.saddle": "votre selle",
  "partRef.pedals": "vos pédales",
  "std.axle.qr-100": "blocage rapide 100 mm",
  "std.axle.qr-130": "blocage rapide 130 mm",
  "std.axle.qr-135": "blocage rapide 135 mm",
  "std.axle.thru-12x100": "axe traversant 12 × 100 mm",
  "std.axle.thru-15x100": "axe traversant 15 × 100 mm",
  "std.axle.thru-12x142": "axe traversant 12 × 142 mm",
  "std.mount.shimano-hg-10": "Shimano HG 8–10 vitesses",
  "std.mount.shimano-hg-11": "Shimano HG",
  "std.mount.shimano-hg-l2-12": "Shimano HG L2",
  "std.mount.sram-xdr": "SRAM XDR",
  "std.mount.campagnolo-fw": "Campagnolo",
  "std.mount.campagnolo-n3w": "Campagnolo N3W",
  "std.shifting.shimano-mech-10": "Shimano mécanique 10 vitesses",
  "std.shifting.shimano-mech-11": "Shimano mécanique 11 vitesses",
  "std.shifting.shimano-mech-12": "Shimano mécanique 12 vitesses",
  "std.shifting.shimano-di2-11": "Shimano Di2 11 vitesses",
  "std.shifting.shimano-di2-12": "Shimano Di2 12 vitesses",
  "std.shifting.sram-mech-10": "SRAM mécanique 10 vitesses",
  "std.shifting.sram-mech-11": "SRAM mécanique 11 vitesses",
  "std.shifting.sram-etap-11": "SRAM eTap 11 vitesses",
  "std.shifting.sram-axs-12": "SRAM AXS 12 vitesses",
  "std.shifting.campagnolo-mech-11": "Campagnolo mécanique 11 vitesses",
  "std.shifting.campagnolo-mech-12": "Campagnolo mécanique 12 vitesses",
  "std.shifting.campagnolo-eps-12": "Campagnolo EPS 12 vitesses",
  "std.shifting.campagnolo-wireless-12": "Campagnolo sans fil 12 vitesses",
  "std.brakeType.disc": "freins à disque",
  "std.brakeType.rim": "freins sur jante",
  "std.rotorMount.centerlock": "Center Lock",
  "std.rotorMount.6-bolt": "6 trous",
  "fit.ok": "Compatible avec votre vélo",
  "fit.notChecked": "Non vérifié pour ce type de pièce",
  "fit.warning": "Compatible, mais {reason}",
  "fit.warningPlain": "Compatible avec une réserve",
  "fit.unknown": "Non confirmé · {reason}",
  "fit.unknownPlain": "Compatibilité non confirmée",
  "fit.incompatible": "Ne convient pas · {reason}",
  "fit.incompatiblePlain": "Ne convient pas",
  "reason.speeds-mismatch": "nombre de vitesses différent",
  "reason.freehub-unsupported": "montage de cassette non accepté par ce corps de roue libre",
  "reason.freehub-swap-needed": "nécessite un autre corps de roue libre",
  "reason.freehub-unknown": "compatibilité du corps de roue libre non confirmée",
  "reason.cassette-exceeds-derailleur-capacity":
    "le plus grand pignon dépasse la capacité du dérailleur",
  "reason.cassette-capacity-unknown": "capacité du dérailleur non confirmée",
  "reason.shifting-mismatch": "système de changement de vitesses différent",
  "reason.shifting-unknown": "système de changement de vitesses non confirmé",
  "reason.brake-type-mismatch": "type de frein incompatible avec le cadre",
  "reason.brake-type-unknown": "type de frein non confirmé",
  "reason.rotor-mount-adapter-needed": "nécessite un adaptateur de disque",
  "reason.rotor-mount-rotors-needed": "nécessite de nouveaux disques",
  "reason.rotor-mount-unknown": "montage des disques non confirmé",
  "reason.front-axle-mismatch": "axe traversant avant incompatible avec la fourche",
  "reason.rear-axle-mismatch": "axe traversant arrière incompatible avec le cadre",
  "reason.front-axle-unknown": "axe traversant avant non confirmé",
  "reason.rear-axle-unknown": "axe traversant arrière non confirmé",
  "reason.tire-too-wide-for-frame": "plus large que le dégagement du cadre",
  "reason.tire-clearance-unknown": "dégagement du cadre non confirmé",
  "reason.hookless-needs-tubeless-tire": "jante hookless : pneu tubeless nécessaire",
  "reason.tire-too-narrow-for-hookless-rim": "trop étroit pour cette jante hookless",
  "reason.tire-narrower-than-recommended":
    "plus étroit que la recommandation du fabricant de la jante",
  "reason.tire-wider-than-recommended": "plus large que la recommandation du fabricant de la jante",
  "reason.tire-rim-unknown": "compatibilité pneu/jante non confirmée",
  "reason.tire-rim-range-unknown": "plage de pneus de la jante non confirmée",
  "reason.tire-tubeless-unknown": "compatibilité tubeless non confirmée",
  "reason.rim-hookless-unknown": "compatibilité hookless non confirmée",
  "reason.speeds-unknown": "nombre de vitesses non confirmé",
  "totals.weight": "Poids total",
  "totals.swapCost": "Coût du changement",
  "totals.bikeValue": "Valeur du vélo",
  "totals.preview": "Aperçu · non enregistré",
  "totals.pickAlternative": "Choisissez une alternative",
  "totals.tapPart": "Touchez une pièce pour comparer",
  "stage.bike": "Vélo",
  "stage.photoAlt": "Votre vélo, côté transmission",
  "stage.drawingAlt": "Vélo de route, côté transmission",
  "marker.drag": "Repère {label}, déplaçable",
  "add.title": "Ajouter mon vélo",
  "add.step": "Étape 1 / 3",
  "add.back": "Retour au garage",
  "add.heading": "Une photo, côté transmission",
  "add.intro":
    "Vélo entier dans le cadre, côté chaîne face à l'appareil, fond uni si possible. Ce sont les inscriptions sur le dérailleur, le pédalier et les jantes qui sont lues.",
  "add.photoPlaceholder": "Photo de votre vélo · côté transmission",
  "add.choose": "Choisir une photo",
  "add.chooseAnother": "Choisir une autre photo",
  "add.noteResize":
    "Redimensionnée et débarrassée des données de localisation dans votre navigateur avant tout envoi.",
  "add.notePrivacy":
    "La photo n'est jamais stockée sur un serveur ; la copie du garage reste sur cet appareil.",
  "add.noteHeic":
    "Le HEIC ne fonctionne que si votre navigateur sait le décoder ; le JPEG fonctionne toujours.",
  "add.identify": "Identifier mes pièces",
  "add.reading": "Lecture de votre vélo…",
  "add.errorPhoto":
    "Cette photo n'a pas pu être lue. Essayez un JPEG ou un PNG du vélo entier, côté transmission.",
  "add.errorHeic":
    "Ce navigateur ne sait pas décoder les photos HEIC. Exportez ou partagez la photo en JPEG, puis réessayez.",
  "add.errorTooLarge":
    "Cette photo dépasse 25 Mo. Exportez une copie JPEG plus petite et réessayez.",
  "add.errorPrepare":
    "Cette photo n'a pas pu être préparée. Essayez un JPEG plus petit du vélo entier.",
  "add.errorIdentify": "L'identification a échoué. Votre photo n'a pas été stockée.",
  "add.errorUnreadable":
    "L'identification a renvoyé une réponse illisible. Votre photo n'a pas été stockée.",
  "add.errorStorage":
    "Ce navigateur a refusé de conserver le résultat pour l'étape suivante. Réessayez.",
  "add.errorUnreachable":
    "L'identification est injoignable pour le moment. Votre photo n'a pas été stockée.",
  "review.title": "Ajouter mon vélo",
  "review.step": "Étape 2 / 3",
  "review.back": "Retour à l'étape photo",
  "review.demoTitle": "Mode démo.",
  "review.demoBody":
    "Aucun modèle de vision n'est encore connecté : ces pièces sont simulées, pas lues sur votre photo. L'appariement au catalogue et les poids ci-dessous sont réels.",
  "bike.pick": "Choisir mon vélo dans la liste",
  "bike.title": "C'est votre vélo ?",
  "bike.titleWhich": "Lequel est votre vélo ?",
  "bike.hint":
    "Nous remplissons ses pièces d'origine et gardons ce que la photo montre de changé. Vous vérifiez le reste.",
  "bike.none": "Un autre vélo, ou je ne sais pas",
  "bike.showAll": "Voir toutes les versions",
  "review.factoryBadge": "Pièce d'origine, à vérifier",
  "part.factory": "d'origine",
  "review.toCheck": "{count} pièces à vérifier",
  "garage.chipFactory": "{count} pièces d'origine à vérifier",
  "review.found": "Nous avons trouvé {count} pièces",
  "review.intro":
    "Vérifiez chacune. Touchez Modifier si nous nous sommes trompés — votre vélo, votre choix.",
  "review.read": "lu « {text} »",
  "review.noMatch": "Pas encore de correspondance au catalogue",
  "review.sure": "Certain",
  "review.likely": "Probable",
  "garage.chipRotorsCenterlock": "Disques Center Lock",
  "garage.chipRotors6Bolt": "Disques 6 trous",
  "garage.chipRotorsUnknown": "Disques : non renseignés",
  "review.rotorsTitle": "Fixation des disques",
  "review.rotorsHint":
    "Regardez le centre d'un disque de frein : un écrou cannelé, c'est Center Lock ; six vis, c'est 6 trous. Cela décide quelles roues acceptent vos disques.",
  "review.rotorsDetected": "Lu sur la photo ({confidence}).",
  "review.rotorsCenterlock": "Center Lock",
  "review.rotors6Bolt": "6 trous",
  "review.rotorsUnknown": "Je ne sais pas",
  "review.notSure": "Incertain",
  "review.ambiguous": "Incertain : {first} ou {second} ?",
  "review.ambiguousPlain": "Incertain sur cette pièce.",
  "review.change": "Modifier",
  "review.closeUp": "Gros plan",
  "review.closeUpHint":
    "Un gros plan des inscriptions de la pièce ({part}) trancherait. Choisissez la bonne ci-dessous, ou revenez en arrière pour ajouter un gros plan.",
  "review.choose": "Choisir : {part}",

  "add.mainPhoto": "Photo principale — vélo entier, côté transmission",
  "add.tipChain":
    "Chaîne et dérailleurs face à l'appareil : c'est de ce côté que les inscriptions se lisent.",
  "add.tipLight": "Lumière du jour si possible, vélo entier dans le cadre, rien devant les roues.",
  "add.closeUpsTitle": "Gros plans (optionnel)",
  "add.closeUpsBody":
    "Inscriptions trop petites sur la photo d'ensemble ? Ajoutez des gros plans dès maintenant — cassette, dérailleur, logos de jante. {max} photos au total maximum.",
  "add.addCloseUps": "Ajouter des gros plans",
  "add.removePhoto": "Retirer cette photo",
  "add.photoKind": "Ce que montre cette photo",
  "photoKind.whole": "Vélo entier",
  "photoKind.wheels": "Roues",
  "photoKind.drivetrain": "Transmission",
  "photoKind.cockpit": "Poste de pilotage",
  "photoKind.other": "Autre",
  "add.photosCount": "{count} / {max} photos",
  "review.closeUpTitle": "Un gros plan trancherait",
  "review.closeUpAsk":
    "Photographiez la pièce ({part}) de près, inscriptions lisibles, côté transmission. Nous relisons juste cette pièce.",
  "review.closeUpMissing":
    "Nous n'avons pas repéré la pièce ({part}). Photographiez-la de près, inscriptions lisibles, côté transmission.",
  "review.closeUpUpload": "Ajouter ce gros plan",
  "review.closeUpReading": "Lecture du gros plan…",
  "review.closeUpSkip": "Ignorer",
  "review.closeUpDone": "Gros plan lu : la pièce ({part}) est mise à jour.",
  "review.closeUpFailed":
    "Ce gros plan n'a pas pu être lu. Réessayez, ou choisissez la pièce ci-dessous.",
  "review.closeUpLimit": "Limite de photos atteinte ({max}). Choisissez la pièce ci-dessous.",
  "review.fromCloseUp": "lu sur un gros plan",

  "review.manual": "Renseigner à la main",
  "review.manualTitle": "Renseigner la pièce ({part}) à la main",
  "review.manualSearch": "Rechercher au catalogue (marque, modèle, code)",
  "review.manualSearchPlaceholder": "ex. Ultegra, XG-1270, 303 S…",
  "review.manualNoResults": "Rien au catalogue pour cette recherche.",
  "review.manualFreeText":
    "Absent du catalogue ? Saisissez-le tel quel — le poids restera inconnu.",
  "review.manualBrand": "Marque",
  "review.manualModel": "Modèle",
  "review.manualSave": "Utiliser cette pièce",
  "review.manualBadge": "Saisie manuelle",
  "review.manualWeightUnknown": "poids inconnu, exclu des totaux",
  "review.addPart": "Ajouter une pièce à la main",
  "part.manualBadge": "saisie manuelle",
  "review.confirm": "C'est bon — ouvrir mon garage",
  "review.saveError":
    "Ce navigateur a refusé d'enregistrer votre vélo (stockage plein ou navigation privée).",
  "review.savedWithoutPhoto":
    "Vélo enregistré sans sa photo : le stockage du navigateur est plein.",

  "catalog.eyebrow": "Catalogue",
  "catalog.title": "Catalogue de pièces",
  "catalog.intro":
    "{count} pièces route, poids et prix publics issus des données sourcées du catalogue. Choisissez jusqu'à 3 pièces d'un même emplacement pour les comparer.",
  "catalog.search": "Rechercher marque, modèle, code",
  "catalog.searchPlaceholder": "ex. Ultegra, XG-1270, 303 S…",
  "catalog.allCategories": "Tout",
  "catalog.allBrands": "Toutes les marques",
  "catalog.brand": "Marque",
  "catalog.sort": "Trier",
  "catalog.sortLightest": "Plus léger",
  "catalog.sortHeaviest": "Plus lourd",
  "catalog.sortCheapest": "Moins cher",
  "catalog.sortPriciest": "Plus cher",
  "catalog.sortBrand": "Marque A–Z",
  "catalog.results": "{count} pièces",
  "catalog.none": "Aucune pièce ne correspond à ces filtres.",
  "catalog.priceUnknown": "prix absent du catalogue",
  "catalog.source": "Source",
  "catalog.compareAdd": "Comparer",
  "catalog.compareRemove": "Retirer de la comparaison",
  "catalog.compareBar": "{count} sélectionnées",
  "catalog.compareGo": "Comparer ces pièces",
  "catalog.compareSameSlot":
    "La comparaison se fait dans un même emplacement : ce choix démarre une nouvelle sélection.",
  "catalog.fitSaved": "Vérifié par rapport à votre vélo enregistré",
  "catalog.fitDemo":
    "Vérifié par rapport au vélo de démonstration — ajoutez le vôtre pour votre compatibilité",
  "compare.eyebrow": "Comparer",
  "compare.title": "Comparer des pièces",
  "compare.intro":
    "Même emplacement, côte à côte. Le € par gramme est calculé par rapport à la pièce la plus lourde ici, uniquement quand les deux prix sont au catalogue.",
  "compare.empty":
    "Choisissez 2 ou 3 pièces du même emplacement dans le catalogue, ou cherchez ci-dessous.",
  "compare.add": "Ajouter une pièce",
  "compare.remove": "Retirer",
  "compare.weight": "Poids",
  "compare.price": "Prix public",
  "compare.perGram": "€ / g gagné vs la plus lourde",
  "compare.fit": "Compatibilité avec votre vélo",
  "compare.lightest": "La plus légère",
  "compare.cheapest": "La moins chère",
  "compare.bestPerGram": "Meilleur €/g",
  "compare.backCatalog": "Retour au catalogue",
  "spec.brakeType": "Type de frein",
  "spec.rotorMount": "Montage des disques",
  "spec.frontAxle": "Axe traversant avant",
  "spec.rearAxle": "Axe traversant arrière",
  "spec.freehubBodies": "Corps de roue libre",
  "spec.alternativeFreehubBodies": "Corps de roue libre en option",
  "spec.rimInternalWidthMm": "Largeur interne de jante",
  "spec.recommendedTireWidthMm": "Largeur de pneu recommandée",
  "spec.hookless": "Hookless",
  "spec.tubelessReady": "Tubeless ready",
  "spec.widthMm": "Largeur",
  "spec.speeds": "Vitesses",
  "spec.mount": "Montage de cassette",
  "spec.alsoFits": "Compatible aussi avec",
  "spec.smallestCog": "Plus petit pignon",
  "spec.largestCog": "Plus grand pignon",
  "spec.chainrings": "Plateaux",
  "spec.crankLengthMm": "Longueur de manivelle",
  "spec.shiftingSystem": "Système de changement de vitesses",
  "spec.maxCog": "Pignon max",
  "spec.yes": "Oui",
  "spec.no": "Non",
  "error.title": "Cette page a rencontré un problème",
  "error.body":
    "Rien n'a été stocké sur un serveur. Rechargez pour réessayer, ou revenez à votre garage.",
  "error.reload": "Recharger",
  "error.back": "Retour au garage",
};

export const DICTIONARIES: Record<Locale, Record<MessageKey, string>> = { en, fr };

export function translate(
  locale: Locale,
  key: MessageKey,
  vars?: Record<string, string | number>,
): string {
  let text: string = DICTIONARIES[locale][key] ?? en[key];
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}

interface I18nValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nValue>({
  locale: "fr",
  setLocale: () => {},
  t: (key, vars) => translate("fr", key, vars),
});

// Locale as an external store: server snapshot is French, client reads localStorage.
let localeCache: Locale | null = null;
const localeListeners = new Set<() => void>();

function readStoredLocale(): Locale {
  if (localeCache) return localeCache;
  try {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    localeCache = stored === "en" ? "en" : "fr";
  } catch {
    localeCache = "fr";
  }
  return localeCache;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const locale = useSyncExternalStore<Locale>(
    (onChange) => {
      localeListeners.add(onChange);
      return () => localeListeners.delete(onChange);
    },
    readStoredLocale,
    () => "fr",
  );

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    localeCache = next;
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // Choice still applies for this session.
    }
    localeListeners.forEach((listener) => listener());
  }, []);

  const t = useCallback(
    (key: MessageKey, vars?: Record<string, string | number>) => translate(locale, key, vars),
    [locale],
  );

  return <I18nContext.Provider value={{ locale, setLocale, t }}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  return useContext(I18nContext);
}

/** FR/EN toggle for headers; 44 px target, pressed state on the active language. */
export function LanguageToggle() {
  const { locale, setLocale } = useI18n();
  return (
    <div className="flex shrink-0 items-center" role="group" aria-label="Language / Langue">
      {(["fr", "en"] as const).map((code) => (
        <button
          key={code}
          type="button"
          aria-pressed={locale === code}
          onClick={() => setLocale(code)}
          className={`flex h-11 min-w-11 items-center justify-center rounded-md px-2 font-mono text-[13px] font-semibold uppercase ${
            locale === code ? "text-signal-ink" : "text-ink-muted"
          }`}
        >
          {code}
        </button>
      ))}
    </div>
  );
}
