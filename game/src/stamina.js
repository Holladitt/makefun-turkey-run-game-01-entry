// stamina.js — sprint + stamina for GOBBLE RUN v2.
// Hold Shift to sprint: faster, but it burns stamina. Stamina refills
// while running normally. Sprinting out of stamina locks sprint until
// the meter refills past the exhaustion line.
(function () {
  "use strict";
  var T = window.GOBBLE_TUNE;

  function update(state, keys, dt) {
    var wantSprint = keys.sprint && !state.hiding;
    if (state.exhausted && state.stamina >= T.STAMINA_EXHAUST_UNTIL) {
      state.exhausted = false;
    }
    if (wantSprint && !state.exhausted && state.stamina > 0) {
      state.sprinting = true;
      state.stamina -= T.STAMINA_DRAIN * dt;
      if (state.stamina <= 0) {
        state.stamina = 0;
        state.exhausted = true;
        state.sprinting = false;
      }
    } else {
      state.sprinting = false;
      state.stamina += T.STAMINA_REGEN * dt;
      if (state.stamina > T.STAMINA_MAX) state.stamina = T.STAMINA_MAX;
    }
  }

  // Current run speed in metres/second, with sprint applied.
  function speed(state) {
    var base = T.STAGE_SPEED[state.stage];
    return state.sprinting ? base * T.SPRINT_MULT : base;
  }

  window.GOBBLE_STAMINA = { update: update, speed: speed };
})();
