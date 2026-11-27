// config.js — tuning, stages, palette, mechanics for GOBBLE RUN.
// One job: every number the game balances on lives here, nowhere else.

export const VIEW = { W: 960, H: 540, GROUND_Y: 452 };

export const TUNING = {
  startLives: 3,
  escapeDistanceM: 1000,
  turkeyX: 220,
  gravity: 0.85,
  jumpVelocity: -14.5,
  baseSpeed: 4.6,
  speedPerStage: 0.7,
  speedPerKm: 0.9,
  farmerCatchGap: 0,
  farmerStartGap: 180,
  farmerMaxGap: 330,
  spottedGap: 150,
  stumbleGapLoss: 70,
  burnGapLoss: 85,
  hideGapGain: 65,
  cornScore: 10,
  meterScore: 1,
  invulnerableFrames: 90,
  stumbleFrames: 28,
  hideFrames: 55,
};

// Stages: farmyard -> barn -> kitchen -> forest (escape).
// Each stage names its palette, its ground, and which hazards it spawns.
export const STAGES = [
  {
    id: "farmyard", name: "FARMYARD", fromM: 0,
    skyTop: "#f7b733", skyBottom: "#e2703a",
    ground: "#8a5a2b", groundTop: "#a9743f", hill: "#7a9b3f",
    accent: "#c96f2e", hazards: ["fence", "hay", "knife"],
    spawnEveryPx: 210, speedBonus: 0,
  },
  {
    id: "barn", name: "BARN", fromM: 300,
    skyTop: "#6b3a1e", skyBottom: "#a35a28",
    ground: "#6e4423", groundTop: "#8a5a30", hill: "#4c2f16",
    accent: "#d8a24a", hazards: ["fence", "hay", "knife", "oven"],
    spawnEveryPx: 185, speedBonus: 0.7,
  },
  {
    id: "kitchen", name: "KITCHEN", fromM: 700,
    skyTop: "#7d2e1d", skyBottom: "#c65a2e",
    ground: "#5e3a26", groundTop: "#7a4a30", hill: "#3d2415",
    accent: "#e8c15a", hazards: ["oven", "knife", "fence", "hay"],
    spawnEveryPx: 160, speedBonus: 1.4,
  },
];

export const HAZARD_DEFS = {
  fence:   { w: 34, h: 58, deadly: false, label: "FENCE" },
  hay:     { w: 78, h: 52, deadly: false, label: "HAYSTACK — hide here!" },
  oven:    { w: 86, h: 74, deadly: true,  label: "HOT OVEN" },
  knife:   { w: 26, h: 86, deadly: true,  label: "CARVING KNIFE" },
};

export const TEXTS = {
  title: "GOBBLE RUN",
  subtitle: "Escape the Thanksgiving Table",
  howTo: [
    "SPACE / CLICK — jump the fences, ovens & knives",
    "DOWN — duck & hide in a haystack (the farmer loses you!)",
    "Grab corn for points. 3 lives. Run 1000 m to the forest.",
    "The farmer is right behind you. Do not get caught!",
  ],
  caughtTitle: "CAUGHT!",
  caughtLine: "The farmer got you... the table is set.",
  escapedTitle: "ESCAPED!",
  escapedLine: "1000 m — you made it to the forest. Free turkey!",
};
