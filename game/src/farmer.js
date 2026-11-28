// farmer.js — the farmer AI for GOBBLE RUN v2.
// Three modes, all visible on screen:
//   chase    — runs behind the turkey, slowly losing ground when calm.
//   spotted  — gap under SPOTTED_GAP: the farmer sprints, "SPOTTED!"
//              flashes, and the chase music gets urgent.
//   searching — the turkey hid in a haystack: the farmer lost the trail,
//              paces back and forth with a "?" over his head and the
//              "SEARCHING..." label until he gives up and resumes chase.
(function () {
  "use strict";
  var T = window.GOBBLE_TUNE;

  function update(state, dt, turkeySpeed) {
    // Timers tick down first.
    if (state.searchT > 0) state.searchT -= dt;
    if (state.spottedT > 0) state.spottedT -= dt;

    if (state.hiding) {
      // The farmer lost the turkey: he searches, the gap grows.
      state.farmerMode = "searching";
      state.searchT = Math.max(state.searchT, 0.5);
      state.gap += T.FARMER_SEARCH_GAIN * dt;
      if (state.gap > T.FARMER_MAX_GAP) state.gap = T.FARMER_MAX_GAP;
      return;
    }

    if (state.farmerMode === "searching") {
      // Came out of the haystack: the farmer is still confused briefly,
      // then picks up the trail again, a little further behind.
      if (state.searchT <= 0) {
        state.farmerMode = "chase";
        state.gap = Math.min(state.gap + T.HIDE_EXIT_BONUS, T.FARMER_MAX_GAP);
      }
      return;
    }

    if (state.gap <= T.SPOTTED_GAP) {
      if (state.farmerMode !== "spotted") {
        state.farmerMode = "spotted";
        state.spottedT = 1.2;
        window.GOBBLE_SOUND.spotted();
      }
      // Spotted: the farmer runs at stage speed + boost. A turkey
      // running normally loses ground; a sprinting turkey (1.45x)
      // pulls away — sprint is the escape tool when the gap is critical.
      var base = T.STAGE_SPEED[state.stage];
      state.gap -= (base + T.FARMER_SPOTTED_BOOST - turkeySpeed) * dt;
    } else {
      state.farmerMode = "chase";
      // Calm chase: the farmer is a touch slower, so a steady runner
      // slowly pulls away — until a stumble lets him close in.
      state.gap += T.FARMER_LAG * dt;
      if (state.gap > T.FARMER_MAX_GAP) state.gap = T.FARMER_MAX_GAP;
    }
    if (state.gap < 0) state.gap = 0;
  }

  // Screen x of the farmer: 7 px per metre of gap behind the turkey.
  function screenX(state) {
    return state.tx - state.gap * 7 - 46;
  }

  window.GOBBLE_FARMER = { update: update, screenX: screenX };
})();
