// level.js — the world ahead of the turkey for GOBBLE RUN v2.
// Everything is placed by distance in metres. The loop asks for the
// turkey's world position and gets collisions, pickups and spawns.
// Hazards, in order of appearance:
//   fence      — wooden fence, jump it (stumble, no life lost)
//   haystack   — hide inside it, the farmer loses you
//   oven       — hot stove / oven zone, from the Barn on (1 life)
//   knife      — carving knife, falls with a 0.8 s warning (1 life)
//   bear trap  — snaps shut in the Woods (1 life)
// Corn is the pickup: score + combo.
(function () {
  "use strict";
  var T = window.GOBBLE_TUNE;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  // Place an obstacle, keeping at least 8 m clear of the previous one
  // so the player never faces an unavoidable fence-plus-oven combo.
  function placeObstacle(state, kind, at, w) {
    if (at < state.lastObAt + 8) at = state.lastObAt + 8;
    state.obstacles.push({ kind: kind, at: at, w: w, passed: false, hit: false });
    state.lastObAt = at;
    return at;
  }

  function spawnAhead(state) {
    var horizon = state.distance + 48;
    var st = state.stage;
    while (state.nextFence < horizon) {
      var placed = placeObstacle(state, "fence", state.nextFence, 0.9);
      state.nextFence = placed + rnd(T.FENCE_GAP[st * 2], T.FENCE_GAP[st * 2 + 1]);
    }
    while (state.nextOven < horizon && st >= 1) {
      var placedO = placeObstacle(state, "oven", state.nextOven, 2.4);
      state.nextOven = placedO + rnd(T.OVEN_GAP[0], T.OVEN_GAP[1]);
    }
    while (state.nextTrap < horizon && st >= 3) {
      var placedT = placeObstacle(state, "trap", state.nextTrap, 1.1);
      state.nextTrap = placedT + rnd(T.TRAP_GAP[0], T.TRAP_GAP[1]);
    }
    while (state.nextKnife < horizon && state.distance >= T.FIRST_KNIFE_M) {
      // The knife aims near where the turkey is now, with a fair miss
      // chance. It stays ARMED until the turkey gets close, then the
      // 0.8 s telegraph starts — so the warning is always meaningful.
      var target = state.distance + rnd(14, 22);
      state.knives.push({ at: target, state: "armed", t: 0, struck: false });
      state.nextKnife += rnd(T.KNIFE_GAP[0], T.KNIFE_GAP[1]);
    }
    while (state.nextCorn < horizon) {
      var high = Math.random() < 0.35;
      state.corns.push({ at: state.nextCorn, high: high, taken: false });
      state.nextCorn += rnd(T.CORN_GAP[0], T.CORN_GAP[1]);
    }
    while (state.nextStack < horizon) {
      state.stacks.push({ at: state.nextStack, used: false });
      state.nextStack += rnd(T.HAYSTACK_EVERY_M[0], T.HAYSTACK_EVERY_M[1]);
    }
  }

  function prune(state) {
    var cut = state.distance - 12;
    function keep(o) { return o.at > cut; }
    state.obstacles = state.obstacles.filter(keep);
    state.corns = state.corns.filter(keep);
    state.stacks = state.stacks.filter(keep);
    state.knives = state.knives.filter(function (k) { return k.at > cut && k.state !== "done"; });
  }

  // Turkey world x in metres (screen stepping shifts it a little).
  function turkeyWorldX(state) {
    return state.distance + (state.tx - T.TURKEY_X) / T.PX_PER_M;
  }

  // Screen x for something placed at world metres `at`.
  function screenX(state, at) {
    return state.tx + (at - turkeyWorldX(state)) * T.PX_PER_M;
  }

  function checkCollisions(state) {
    var wx = turkeyWorldX(state);
    var feet = state.ty; // turkey feet y
    var i, o;
    for (i = 0; i < state.obstacles.length; i++) {
      o = state.obstacles[i];
      if (o.passed || o.hit) continue;
      var overlap = wx + 0.55 > o.at && wx - 0.55 < o.at + o.w;
      if (!overlap) {
        if (wx - 0.55 > o.at + o.w) o.passed = true;
        continue;
      }
      if (state.onGround) {
        o.hit = true;
        if (o.kind === "fence") {
          window.GOBBLE_SOUND.thud();
          window.GOBBLE_STATE.stumble(state);
        } else {
          window.GOBBLE_SOUND.hurt();
          if (window.GOBBLE_STATE.takeHit(state, o.kind === "oven" ? "oven" : "bear trap")) {
            window.GOBBLE_STATE.finishRun(state, "caught");
          }
        }
      } else if (wx - 0.55 > o.at + o.w) {
        o.passed = true;
      }
    }
    // Corn pickups.
    for (i = 0; i < state.corns.length; i++) {
      var c = state.corns[i];
      if (c.taken) continue;
      var cy = c.high ? T.GROUND_Y - 118 : T.GROUND_Y - 34;
      if (Math.abs(wx - c.at) < 0.9 && Math.abs((feet - 34) - cy) < 52) {
        c.taken = true;
        window.GOBBLE_STATE.addCorn(state);
        window.GOBBLE_SOUND.corn();
      }
    }
    // Knives: they strike when their timer runs out.
    for (i = 0; i < state.knives.length; i++) {
      var k = state.knives[i];
      if (k.state === "landed" && !k.struck) {
        k.struck = true;
        if (Math.abs(wx - k.at) < 0.9 && state.onGround) {
          window.GOBBLE_SOUND.hurt();
          if (window.GOBBLE_STATE.takeHit(state, "carving knife")) {
            window.GOBBLE_STATE.finishRun(state, "caught");
          }
        }
      }
    }
  }

  // Knife timers: armed -> warn (0.8 s telegraph once the turkey is
  // close) -> fall (0.22 s) -> landed -> done. The knife arms early
  // enough that the turkey gets the FULL telegraph as reaction time:
  // it arms about one telegraph-plus-fall of travel away.
  function updateKnives(state, dt) {
    var wx = turkeyWorldX(state);
    var speed = window.GOBBLE_STAMINA.speed(state);
    var armAt = speed * (T.KNIFE_TELEGRAPH_S + 0.25) + 1.0;
    for (var i = 0; i < state.knives.length; i++) {
      var k = state.knives[i];
      if (k.state === "armed") {
        if (k.at - wx < armAt) {
          k.state = "warn";
          k.t = T.KNIFE_TELEGRAPH_S;
          window.GOBBLE_SOUND.warn();
        }
        continue;
      }
      k.t -= dt;
      if (k.state === "warn" && k.t <= 0) { k.state = "fall"; k.t = 0.22; }
      else if (k.state === "fall" && k.t <= 0) { k.state = "landed"; k.t = 0.9; }
      else if (k.state === "landed" && k.t <= 0) { k.state = "done"; }
    }
  }

  // Try to hide: only next to a fresh haystack, only on the ground.
  function tryHide(state) {
    if (state.hiding || !state.onGround) return false;
    var wx = turkeyWorldX(state);
    for (var i = 0; i < state.stacks.length; i++) {
      var s = state.stacks[i];
      if (!s.used && Math.abs(wx - s.at) < 1.8) {
        s.used = true;
        state.hiding = true;
        state.hideT = T.HIDE_MAX_S;
        state.hideStack = s;
        window.GOBBLE_SOUND.hide();
        return true;
      }
    }
    return false;
  }

  window.GOBBLE_LEVEL = {
    spawnAhead: spawnAhead,
    prune: prune,
    turkeyWorldX: turkeyWorldX,
    screenX: screenX,
    checkCollisions: checkCollisions,
    updateKnives: updateKnives,
    tryHide: tryHide,
  };
})();
