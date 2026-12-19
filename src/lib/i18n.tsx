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
  "part.includedInSystem": "Included with the shift-brake levers",
  "part.includedWeight": "incl.",
  "swap.eyebrow": "Swap",
  "swap.close": "Close swap panel",
  "swap.sortLabel": "Sort alternatives",
  "swap.sortPerGram": "€ per gram saved",
  "swap.sortLightest": "Lightest",
  "swap.sortCheapest": "Cheapest",
  "swap.none": "No catalog alternative for this slot yet.",
  "swap.explainIncompatible":
    "The {part} does not fit this bike — the rules above say why, before you spend anything.",
  "swap.explainCompatible":
    "Compatibility for the {part} is checked by tested rules against your frame and current parts, not guessed. Weights and prices come from the catalog sources.",
  "swap.explainCurrent":
    "Currently: {part}. Pick an alternative to preview the weight and cost change.",
  "swap.explainUnknown":
    "This part is not identified yet, so alternatives are shown without a weight delta.",
  "swap.preview": "Preview on my bike",
  "swap.whereToBuy": "Where to buy",
  "swap.alternatives": "Swap alternatives",
  "swap.perGramSaved": "{price} per gram saved",
  "fit.ok": "Fits your bike",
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
  "review.found": "We found {count} parts",
  "review.intro": "Check each one. Tap Change if we got it wrong — your bike, your call.",
  "review.read": "read “{text}”",
  "review.noMatch": "No catalog match yet",
  "review.sure": "Sure",
  "review.likely": "Likely",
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
  "part.includedInSystem": "Inclus avec les leviers (système levier-frein)",
  "part.includedWeight": "inclus",
  "swap.eyebrow": "Remplacement",
  "swap.close": "Fermer le panneau de remplacement",
  "swap.sortLabel": "Trier les alternatives",
  "swap.sortPerGram": "€ par gramme gagné",
  "swap.sortLightest": "Plus léger",
  "swap.sortCheapest": "Moins cher",
  "swap.none": "Pas encore d'alternative au catalogue pour cette pièce.",
  "swap.explainIncompatible":
    "Le {part} ne convient pas à ce vélo — les règles ci-dessus disent pourquoi, avant tout achat.",
  "swap.explainCompatible":
    "La compatibilité du {part} est vérifiée par des règles testées, par rapport à votre cadre et à vos pièces actuelles, sans deviner. Poids et prix viennent des sources du catalogue.",
  "swap.explainCurrent":
    "Actuellement : {part}. Choisissez une alternative pour voir le changement de poids et de coût.",
  "swap.explainUnknown":
    "Cette pièce n'est pas encore identifiée, les alternatives sont donc affichées sans écart de poids.",
  "swap.preview": "Aperçu sur mon vélo",
  "swap.whereToBuy": "Où l'acheter",
  "swap.alternatives": "Alternatives de remplacement",
  "swap.perGramSaved": "{price} par gramme gagné",
  "fit.ok": "Compatible avec votre vélo",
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
  "review.found": "Nous avons trouvé {count} pièces",
  "review.intro":
    "Vérifiez chacune. Touchez Modifier si nous nous sommes trompés — votre vélo, votre choix.",
  "review.read": "lu « {text} »",
  "review.noMatch": "Pas encore de correspondance au catalogue",
  "review.sure": "Certain",
  "review.likely": "Probable",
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
