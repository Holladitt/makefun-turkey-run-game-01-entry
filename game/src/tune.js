// tune.js — all tuning numbers for GOBBLE RUN v2.
// One place to change the feel of the game: speeds, stages, hazards,
// stamina, farmer chase, scoring. Everything is in metres for distance
// and pixels for the screen; 1 metre = 26 px on the ground.
(function () {
  "use strict";
  var T = {};

  // Canvas + ground
  T.W = 960;
  T.H = 540;
  T.GROUND_Y = 470;          // y of the ground line
  T.PX_PER_M = 26;           // metres -> screen pixels
  T.GOAL_M = 1000;           // escape distance
  T.LIVES = 3;

  // Turkey movement
  T.GRAVITY = 2600;          // px/s^2
  T.JUMP_V = -820;           // px/s
  T.TURKEY_X = 175;          // resting screen x of the turkey
  T.TURKEY_MIN_X = 90;       // how far back the player can step
  T.TURKEY_MAX_X = 430;      // how far forward the player can step
  T.STEP_SPEED = 150;        // px/s sideways with Left/Right

  // Speed per stage, metres/second. Sprint multiplies it.
  T.STAGE_SPEED = [6.6, 7.6, 8.6, 9.6];
  T.SPRINT_MULT = 1.45;

  // Stages: name, colour mood, distance band, banner note.
  T.STAGES = [
    { name: "FARMYARD", sub: "Fences & haystacks — learn to jump",
      skyTop: "#f7b267", skyBot: "#f4845f", ground: "#8a5a2b", grass: "#7fae4c", from: 0 },
    { name: "BARN", sub: "NEW HAZARD: HOT STOVE — jump the fire",
      skyTop: "#e07a4f", skyBot: "#b65c39", ground: "#6e4520", grass: "#a9803e", from: 250 },
    { name: "KITCHEN", sub: "NEW HAZARD: CARVING KNIFE — watch the shadow!",
      skyTop: "#d96b4f", skyBot: "#93402e", ground: "#5d3a22", grass: "#b5652f", from: 500 },
    { name: "WOODS", sub: "NEW HAZARD: BEAR TRAP — the last 250 m to freedom",
      skyTop: "#3f6b3a", skyBot: "#274d2a", ground: "#4a3520", grass: "#2f5d33", from: 750 },
  ];

  // Farmer chase. Gap is metres behind the turkey.
  T.FARMER_START_GAP = 42;   // metres behind at the start
  T.FARMER_LAG = 0.35;       // m/s slower than the turkey when calm
  T.SPOTTED_GAP = 14;        // below this the farmer sprints (SPOTTED!)
  T.FARMER_SPOTTED_BOOST = 0.9; // m/s faster than the turkey when spotted
  T.FARMER_SEARCH_GAIN = 2.5;   // m/s the gap grows while the farmer searches
  T.FARMER_MAX_GAP = 48;     // the farmer never falls further back than this
  T.STUMBLE_GAP_LOSS = 14;   // metres lost when tripping on a fence
  T.HIT_GAP_LOSS = 10;       // metres lost when hit by knife / oven / trap
  T.HIDE_EXIT_BONUS = 8;     // extra metres gained when leaving a haystack

  // Fairness (the v2 promise): passive player survives >= 12 s.
  T.FIRST_FENCE_M = 88;      // first fence appears here (about 13 s in)
  T.FIRST_KNIFE_M = 100;     // no carving knife in the first 100 m
  T.KNIFE_TELEGRAPH_S = 0.8; // warning before the knife lands
  T.INVULN_S = 1.6;          // seconds of mercy after a hit

  // Stamina: sprint drains, normal running refills.
  T.STAMINA_MAX = 100;
  T.STAMINA_DRAIN = 26;      // per second while sprinting
  T.STAMINA_REGEN = 14;      // per second while running normally
  T.STAMINA_EXHAUST_UNTIL = 30; // must refill to this before sprinting again

  // Hiding in a haystack.
  T.HIDE_MAX_S = 4;          // seconds the farmer searches before giving up
  T.HAYSTACK_EVERY_M = [120, 190]; // spawn gap range for haystacks

  // Spawning (distances in metres, per stage the gaps shrink).
  T.FENCE_GAP = [52, 78, 46, 68, 40, 60, 36, 54]; // [min,max] per stage
  T.OVEN_GAP = [95, 150];    // hot stove / oven, from stage 2 on
  T.KNIFE_GAP = [75, 115];   // carving knife, only after 100 m
  T.TRAP_GAP = [60, 100];    // bear trap, woods only
  T.CORN_GAP = [14, 26];     // corn pickups

  // Scoring
  T.PTS_PER_M = 10;          // points per metre run
  T.CORN_PTS = 25;           // base points per corn
  T.COMBO_STEP = 3;          // every 3 corn in a row raises the multiplier
  T.COMBO_MAX = 5;

  window.GOBBLE_TUNE = T;
})();
