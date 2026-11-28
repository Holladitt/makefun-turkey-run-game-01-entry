// game.js — the game loop for GOBBLE RUN v2.
// Owns the canvas, the frame loop, physics, hiding, autopilot and the
// debug hook (window.__gobble) that the play-test reads.
(function () {
  "use strict";
  var T = window.GOBBLE_TUNE;
  var S = window.GOBBLE_STATE;
  var K = window.GOBBLE_KEYS;
  var LV = window.GOBBLE_LEVEL;
  var FM = window.GOBBLE_FARMER;
  var ST = window.GOBBLE_STAMINA;
  var DR = window.GOBBLE_DRAW;
  var HD = window.GOBBLE_HUD;
  var SD = window.GOBBLE_SOUND;

  var state = S.fresh();
  var canvas, ctx;
  var lastTs = 0;
  var auto = false; // autopilot, enabled with ?auto=1

  function query(name) {
    var m = new RegExp("[?&]" + name + "=([^&]*)").exec(window.location.search);
    return m ? decodeURIComponent(m[1]) : null;
  }

  function resetRun() {
    var best = state.best, bestDist = state.bestDist;
    state = S.fresh();
    state.best = best;
    state.bestDist = bestDist;
    state.mode = "play";
    state.banner = "STAGE 1 — FARMYARD";
    state.bannerT = 2.4;
  }

  function startIfTitle() {
    if (state.mode === "title") resetRun();
    else if (state.mode === "caught" || state.mode === "escaped") resetRun();
  }

  function restart() {
    if (state.mode === "caught" || state.mode === "escaped") resetRun();
  }

  function togglePause() {
    if (state.mode === "play") { state.prevMode = "play"; state.mode = "paused"; }
    else if (state.mode === "paused") { state.mode = "play"; }
  }

  // --- autopilot: plays through the same keys object a human uses ---
  function autopilot() {
    var wx = LV.turkeyWorldX(state);
    K.left = false; K.right = false; K.jumpPressed = false; K.down = false;
    K.sprint = state.gap < 14 && state.stamina > 45 && !state.exhausted;
    if (state.hiding) {
      // Stay hidden until the farmer is confused enough, then slip out.
      if (state.hideT < 1.2 || state.gap > 40) { state.hiding = false; }
      return;
    }
    // Hide when the farmer is about to catch us and a stack is near.
    if (state.gap < 10) {
      for (var i = 0; i < state.stacks.length; i++) {
        var s = state.stacks[i];
        if (!s.used && s.at > wx - 0.5 && s.at < wx + 2.2) { K.down = true; return; }
      }
    }
    // Dodge a telegraphed knife: while any knife is warning or falling,
    // keep stepping away from its landing spot. Holding the key the
    // whole time also stops the re-centre drift from pulling us back
    // into the blade.
    for (var j = 0; j < state.knives.length; j++) {
      var k = state.knives[j];
      if (k.state === "warn" || k.state === "fall") {
        if (k.at > wx) K.left = true; else K.right = true;
      }
    }
    // Jump the nearest obstacle ahead. Jump early enough that the
    // turkey lands past the far edge of the obstacle.
    var nearest = null;
    for (var m = 0; m < state.obstacles.length; m++) {
      var o = state.obstacles[m];
      if (o.passed || o.hit) continue;
      var d = o.at - wx;
      if (d > -0.2 && d < 5.5 && (!nearest || d < nearest.at - wx)) nearest = o;
    }
    if (nearest && state.onGround) {
      var dist = nearest.at - wx;
      var speed = ST.speed(state);
      var airTime = 2 * 820 / T.GRAVITY; // ~0.63 s in the air
      // Jump when the landing point (speed*airTime past the jump point)
      // clears the obstacle's far edge with a little margin.
      if (dist < speed * airTime - nearest.w - 0.75) K.jumpPressed = true;
    }
  }

  function step(dt) {
    if (dt > 0.05) dt = 0.05; // clamp tab-switch jumps
    state.time += dt;
    if (state.bannerT > 0) state.bannerT -= dt;
    if (state.invulnT > 0) state.invulnT -= dt;
    if (state.flashT > 0) state.flashT -= dt;
    if (state.panicT > 0) state.panicT -= dt;

    if (state.mode === "title") return;
    if (state.mode !== "play") return;

    if (auto) autopilot();

    // Hiding: the world stops, the farmer searches.
    if (state.hiding) {
      state.hideT -= dt;
      if (state.hideT <= 0 || K.jumpPressed) {
        state.hiding = false;
        state.hideStack = null;
      }
      FM.update(state, dt, 0);
      K.jumpPressed = false;
      return;
    }
    if (K.down && LV.tryHide(state)) { K.jumpPressed = false; return; }

    // Stamina + speed.
    ST.update(state, K, dt);
    var speed = ST.speed(state); // m/s
    var dx = speed * dt;
    state.distance += dx;
    state.score += T.PTS_PER_M * dx;
    state.runCycle += dt * speed * 1.6;

    // Stage changes.
    var si = S.stageIndexFor(state.distance);
    if (si !== state.stage) { S.setStage(state, si); SD.stage(); }

    // Sideways stepping. No key held: drift back to the running spot,
    // so a dodge never leaves the turkey lagging behind the world.
    if (K.left) state.tx -= T.STEP_SPEED * dt;
    if (K.right) state.tx += T.STEP_SPEED * dt;
    if (!K.left && !K.right) {
      var drift = T.TURKEY_X - state.tx;
      var stepBack = 90 * dt;
      if (Math.abs(drift) <= stepBack) state.tx = T.TURKEY_X;
      else state.tx += Math.sign(drift) * stepBack;
    }
    if (state.tx < T.TURKEY_MIN_X) state.tx = T.TURKEY_MIN_X;
    if (state.tx > T.TURKEY_MAX_X) state.tx = T.TURKEY_MAX_X;

    // Jump physics.
    if (K.jumpPressed && state.onGround) {
      state.vy = T.JUMP_V;
      state.onGround = false;
      SD.jump();
    }
    K.jumpPressed = false;
    if (!state.onGround) {
      state.vy += T.GRAVITY * dt;
      state.ty += state.vy * dt;
      if (state.ty >= T.GROUND_Y) { state.ty = T.GROUND_Y; state.vy = 0; state.onGround = true; }
    }

    // World: spawn, knives, collisions, farmer.
    LV.spawnAhead(state);
    LV.updateKnives(state, dt);
    LV.checkCollisions(state);
    if (state.mode !== "play") { endMode(); return; }
    LV.prune(state);
    FM.update(state, dt, speed);

    // Caught by the farmer?
    if (state.gap <= 0) {
      S.finishRun(state, "caught");
      state.endReason = "farmer";
      SD.caught();
      return;
    }
    // Escaped!
    if (state.distance >= T.GOAL_M) {
      S.finishRun(state, "escaped");
      SD.escaped();
      return;
    }
  }

  function endMode() {
    if (state.mode === "caught") SD.caught();
    if (state.mode === "escaped") SD.escaped();
  }

  function render() {
    if (!ctx) return;
    ctx.clearRect(0, 0, T.W, T.H);
    if (state.mode === "title") {
      DR.background(ctx, state);
      DR.turkey(ctx, state);
      HD.title(ctx, state);
      return;
    }
    DR.background(ctx, state);
    DR.world(ctx, state);
    DR.farmer(ctx, state);
    DR.turkey(ctx, state);
    HD.hud(ctx, state);
    if (state.mode === "caught" || state.mode === "escaped") HD.end(ctx, state);
    else if (state.mode === "paused") HD.paused(ctx);
  }

  function frame(ts) {
    var dt = lastTs ? (ts - lastTs) / 1000 : 0.016;
    lastTs = ts;
    step(dt);
    render();
    requestAnimationFrame(frame);
  }

  function init() {
    canvas = document.getElementById("game");
    ctx = canvas.getContext("2d");
    canvas.width = T.W;
    canvas.height = T.H;
    auto = query("auto") === "1";
    window.GOBBLE_CONTROLS.init();
    // Debug hook for play-tests: live state, no gameplay effect.
    window.__gobble = {
      get state() { return state; },
      get mode() { return state.mode; },
      get distance() { return state.distance; },
      get lives() { return state.lives; },
      get gap() { return state.gap; },
      get stamina() { return state.stamina; },
      get score() { return state.score; },
      get farmerMode() { return state.farmerMode; },
      get stage() { return state.stage; },
      get combo() { return state.combo; },
      get hiding() { return state.hiding; },
      auto: auto,
    };
    if (query("start") === "1") resetRun();
    requestAnimationFrame(frame);
  }

  window.GOBBLE_GAME = {
    init: init, startIfTitle: startIfTitle, restart: restart,
    togglePause: togglePause,
    get state() { return state; },
  };
  document.addEventListener("DOMContentLoaded", init);
})();
