// state.js — the single game state object for GOBBLE RUN v2.
// Holds everything about a run: mode, distance, lives, stamina, combo,
// farmer gap, hiding, stage, timers. No drawing here, no input here.
(function () {
  "use strict";
  var T = window.GOBBLE_TUNE;

  function stageIndexFor(distance) {
    var i = 0;
    for (var s = 0; s < T.STAGES.length; s++) {
      if (distance >= T.STAGES[s].from) i = s;
    }
    return i;
  }

  function freshState() {
    return {
      mode: "title",        // title | play | caught | escaped | paused
      prevMode: "play",
      time: 0,              // seconds since run start (play time only)
      distance: 0,          // metres run
      score: 0,
      best: 0,
      bestDist: 0,
      lives: T.LIVES,
      stamina: T.STAMINA_MAX,
      exhausted: false,
      combo: 0,             // corn in a row without a hit
      comboMult: 1,
      stage: 0,
      banner: "",           // stage banner text
      bannerT: 0,           // seconds left showing the banner
      gap: T.FARMER_START_GAP, // farmer distance behind, metres
      farmerMode: "chase",  // chase | searching | spotted
      searchT: 0,           // seconds left in SEARCHING
      hiding: false,        // turkey inside a haystack
      hideT: 0,
      hideStack: null,      // the haystack we are hiding in
      invulnT: 0,           // mercy seconds after a hit
      flashT: 0,            // red flash timer after a hit
      spottedT: 0,          // SPOTTED! label timer
      // turkey physics (screen space)
      tx: T.TURKEY_X,
      ty: T.GROUND_Y,
      vy: 0,
      onGround: true,
      ducking: false,
      sprinting: false,
      runCycle: 0,          // leg animation phase
      panicT: 0,            // turkey panic wobble after a hit
      // world (positions in metres, ahead of the turkey)
      obstacles: [],        // {kind, at, w, passed, hit}
      corns: [],            // {at, y, taken}
      stacks: [],           // haystacks {at, used}
      knives: [],           // falling knives {at, state, t}
      nextFence: T.FIRST_FENCE_M,
      nextOven: 300,
      nextKnife: 130,
      nextTrap: 790,
      nextCorn: 18,
      nextStack: 62,
      lastObAt: 0,          // position of the last placed obstacle
      endReason: "",
      muted: false,
    };
  }

  // Combo multiplier: +1 every COMBO_STEP corn, capped.
  function comboMultFor(combo) {
    var m = 1 + Math.floor(combo / T.COMBO_STEP);
    return m > T.COMBO_MAX ? T.COMBO_MAX : m;
  }

  function addCorn(state) {
    state.combo += 1;
    state.comboMult = comboMultFor(state.combo);
    state.score += T.CORN_PTS * state.comboMult;
  }

  function breakCombo(state) {
    state.combo = 0;
    state.comboMult = 1;
  }

  // A hit: lose a life, lose ground to the farmer, brief mercy.
  // Returns true when the run ends (caught by lives).
  function takeHit(state, kind) {
    if (state.invulnT > 0 || state.mode !== "play") return false;
    state.lives -= 1;
    state.gap -= T.HIT_GAP_LOSS;
    state.invulnT = T.INVULN_S;
    state.flashT = 0.45;
    state.panicT = 0.7;
    breakCombo(state);
    state.endReason = kind;
    if (state.lives <= 0) {
      state.gap = 0;
      return true;
    }
    return false;
  }

  // Tripping on a fence: no life lost in v2 (fairer), but the farmer
  // closes in a lot and the combo breaks.
  function stumble(state) {
    if (state.invulnT > 0 || state.mode !== "play") return;
    state.gap -= T.STUMBLE_GAP_LOSS;
    state.invulnT = T.INVULN_S;
    state.flashT = 0.3;
    state.panicT = 0.6;
    breakCombo(state);
  }

  function setStage(state, idx) {
    if (idx === state.stage) return;
    state.stage = idx;
    var st = T.STAGES[idx];
    state.banner = "STAGE " + (idx + 1) + " — " + st.name;
    state.bannerT = 2.4;
  }

  function finishRun(state, mode) {
    state.mode = mode;
    if (state.score > state.best) state.best = state.score;
    if (state.distance > state.bestDist) state.bestDist = state.distance;
  }

  window.GOBBLE_STATE = {
    fresh: freshState,
    stageIndexFor: stageIndexFor,
    addCorn: addCorn,
    takeHit: takeHit,
    stumble: stumble,
    setStage: setStage,
    finishRun: finishRun,
  };
})();
