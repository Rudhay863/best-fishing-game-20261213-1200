// The Kelpwater catalogue: every fish, spot and piece of tackle in Dawn Ledger.
// Depth is metres below the surface. Value is coins per kilogram before streaks.

export const SPECIES = [
  { id: "sprat", name: "Copper Sprat", latin: "Sprattus cupreus", rarity: "common",
    depth: [0.4, 1.6], weight: [0.08, 0.4], valuePerKg: 30, fight: 0.25, stamina: 0.5,
    spots: ["kelp", "piles"], hours: [6, 19], lure: "feather",
    body: "#d99a4e", belly: "#f4e3bb", fin: "#a8642c", stripe: "#8a4f22", shape: "slim",
    note: "Flashes copper when a shoal turns under the pier." },
  { id: "perch", name: "Kelp Perch", latin: "Perca kelpensis", rarity: "common",
    depth: [0.8, 2.6], weight: [0.3, 1.4], valuePerKg: 34, fight: 0.45, stamina: 0.8,
    spots: ["kelp", "piles"], hours: [6, 18], lure: "feather",
    body: "#5d8a4f", belly: "#e8e4b8", fin: "#3c6234", stripe: "#2c4a2a", shape: "deep",
    note: "Holds in the kelp shade and darts at anything that twitches." },
  { id: "mullet", name: "Harbour Mullet", latin: "Mugil portus", rarity: "common",
    depth: [0.3, 1.2], weight: [0.5, 2.2], valuePerKg: 28, fight: 0.55, stamina: 1.0,
    spots: ["kelp", "buoy"], hours: [7, 17], lure: "bread",
    body: "#8fa5a8", belly: "#eef0e4", fin: "#5d767c", stripe: "#6d8a90", shape: "round",
    note: "Cruises the surface film, mouthing at drifting crumbs." },
  { id: "bream", name: "Lantern Bream", latin: "Abramis lucerna", rarity: "uncommon",
    depth: [1.8, 3.8], weight: [0.6, 2.6], valuePerKg: 48, fight: 0.6, stamina: 1.1,
    spots: ["piles", "channel"], hours: [6, 10], lure: "worm",
    body: "#c9b458", belly: "#f2e8c4", fin: "#9a8438", stripe: "#7d6c2e", shape: "deep",
    note: "Golden at first light, gone by the time the harbour wakes." },
  { id: "codling", name: "Pier Codling", latin: "Gadus pontis", rarity: "uncommon",
    depth: [2.6, 5.2], weight: [0.8, 3.4], valuePerKg: 43, fight: 0.7, stamina: 1.3,
    spots: ["piles", "channel"], hours: [6, 19], lure: "worm",
    body: "#7a7a52", belly: "#e6e2c8", fin: "#565638", stripe: "#4a4a30", shape: "long",
    note: "Lives under the piles and sulks on the bottom once hooked." },
  { id: "mackerel", name: "Brass Mackerel", latin: "Scomber aeneus", rarity: "uncommon",
    depth: [0.6, 2.2], weight: [0.4, 1.6], valuePerKg: 55, fight: 0.95, stamina: 0.9,
    spots: ["buoy", "channel"], hours: [8, 18], lure: "spoon",
    body: "#3f7d86", belly: "#eef2e2", fin: "#2a5a62", stripe: "#173f46", shape: "slim",
    note: "Runs in bright schools and fights well above its weight." },
  { id: "sole", name: "Ledger Sole", latin: "Solea tabula", rarity: "rare",
    depth: [3.6, 6.0], weight: [0.7, 2.4], valuePerKg: 83, fight: 0.5, stamina: 1.2,
    spots: ["channel"], hours: [6, 19], lure: "worm",
    body: "#a08b62", belly: "#f0e8d4", fin: "#7d6a48", stripe: "#6a5838", shape: "flat",
    note: "Flat as a page, patient as a clerk, worth good money." },
  { id: "bass", name: "Storm Bass", latin: "Dicentrarchus tempesta", rarity: "rare",
    depth: [1.0, 3.2], weight: [1.2, 4.8], valuePerKg: 75, fight: 1.15, stamina: 1.6,
    spots: ["buoy", "kelp"], hours: [15, 19], lure: "spoon",
    body: "#5b7d8c", belly: "#eef0e0", fin: "#3d5a68", stripe: "#2c4450", shape: "long",
    note: "Comes in with the evening chop and hits a spoon hard." },
  { id: "eel", name: "Ink Eel", latin: "Anguilla atramentum", rarity: "rare",
    depth: [3.0, 5.6], weight: [0.9, 3.2], valuePerKg: 66, fight: 0.85, stamina: 1.8,
    spots: ["piles", "channel"], hours: [16, 19], lure: "worm",
    body: "#3a4a42", belly: "#b8c4ae", fin: "#26322c", stripe: "#1c2622", shape: "eel",
    note: "Ties itself in knots around the piles if you give it slack." },
  { id: "gurnard", name: "Crimson Gurnard", latin: "Trigla rubra", rarity: "rare",
    depth: [2.2, 4.6], weight: [0.5, 1.9], valuePerKg: 97, fight: 0.8, stamina: 1.1,
    spots: ["channel", "buoy"], hours: [9, 16], lure: "feather",
    body: "#b5502f", belly: "#f4ddc0", fin: "#8c3a22", stripe: "#74301c", shape: "deep",
    note: "Walks the seabed on finger fins and grunts when lifted." },
  { id: "stargazer", name: "Dusk Stargazer", latin: "Uranoscopus crepusculum", rarity: "legendary",
    depth: [4.2, 6.4], weight: [1.6, 5.4], valuePerKg: 138, fight: 1.05, stamina: 2.0,
    spots: ["channel"], hours: [17, 19], lure: "spoon",
    body: "#4a4468", belly: "#cfc8e4", fin: "#342e4e", stripe: "#e8b34b", shape: "round",
    note: "Buried to its eyes all day. At dusk it looks up, and bites." },
  { id: "brassback", name: "Old Brassback", latin: "Cyprinus vetus", rarity: "legendary",
    depth: [1.4, 3.6], weight: [3.5, 9.5], valuePerKg: 172, fight: 1.45, stamina: 2.8,
    spots: ["buoy"], hours: [17, 19], lure: "bread",
    body: "#b8862e", belly: "#f6e6bc", fin: "#8a5f1e", stripe: "#6e4c16", shape: "round",
    note: "The harbour legend. One brass scale from it buys a round." },
];

export const SPOTS = [
  { id: "kelp", name: "Kelp Edge", depth: "0–3 m", maxDepth: 3.2,
    blurb: "shallow, busy, kind to beginners", cast: [0.30, 0.62] },
  { id: "piles", name: "Pier Piles", depth: "1–5 m", maxDepth: 5.4,
    blurb: "shade and structure, steady fish", cast: [0.42, 0.74] },
  { id: "channel", name: "Deep Channel", depth: "3–7 m", maxDepth: 7.0,
    blurb: "slow water, heavy and rare fish", cast: [0.58, 0.92] },
  { id: "buoy", name: "Lantern Buoy", depth: "1–4 m", maxDepth: 4.2,
    blurb: "open water, runners and the legend", cast: [0.66, 1.0] },
];

export const LURES = [
  { id: "feather", name: "Feather jig", blurb: "sprat, perch and gurnard" },
  { id: "worm", name: "Ragworm", blurb: "bream, codling, sole and eel" },
  { id: "spoon", name: "Brass spoon", blurb: "mackerel, bass and stargazer" },
  { id: "bread", name: "Bread crust", blurb: "mullet — and Old Brassback" },
];

export const GEAR = [
  { id: "rod", name: "Rod", max: 3,
    levels: ["Split-cane hand rod", "Greenheart pier rod", "Carbon harbour rod", "Master's kelp rod"],
    prices: [0, 90, 220, 460],
    blurb: "Longer casts, faster reeling, a kinder bend under load." },
  { id: "line", name: "Line", max: 3,
    levels: ["Twine, 4 lb", "Braided, 8 lb", "Fluorocarbon, 14 lb", "Harbourmaster's 22 lb"],
    prices: [0, 70, 180, 380],
    blurb: "Raises the tension the line survives before it snaps." },
  { id: "reel", name: "Reel", max: 3,
    levels: ["Wooden spool", "Brass centrepin", "Geared harbour reel", "Tournament drag reel"],
    prices: [0, 80, 200, 420],
    blurb: "Gains line quicker and bleeds tension while you hold." },
  { id: "bait", name: "Bait & scent", max: 3,
    levels: ["Plain hook", "Scented oil", "Harbour chum mix", "Lantern-keeper's secret"],
    prices: [0, 60, 150, 320],
    blurb: "Fish find the lure sooner and nibble with more conviction." },
  { id: "lantern", name: "Pier lantern", max: 2,
    levels: ["Unlit", "Oil lantern", "Brass storm lantern"],
    prices: [0, 120, 300],
    blurb: "Draws the dusk fish in. Legendary odds rise after 17:00." },
  { id: "creel", name: "Creel", max: 2,
    levels: ["Canvas bag", "Wicker creel", "Iced harbour creel"],
    prices: [0, 100, 260],
    blurb: "Every fish keeps better: streak bonus grows by half again." },
];

export const WEATHERS = [
  { id: "calm", name: "glass calm", bite: 1.0, note: "the surface holds the sky" },
  { id: "breeze", name: "sea breeze", bite: 1.18, note: "a ripple wakes the shallow fish" },
  { id: "chop", name: "evening chop", bite: 1.3, note: "bass water — cast into the foam" },
  { id: "squall", name: "rain squall", bite: 0.82, note: "fish go deep until it passes" },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}
export function spotById(id) {
  return SPOTS.find((s) => s.id === id) || SPOTS[0];
}
export function rarityRank(rarity) {
  return { common: 0, uncommon: 1, rare: 2, legendary: 3 }[rarity] ?? 0;
}
