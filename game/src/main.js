// main.js — game state machine + loop. One job: own the run state
// (title / play / paused / caught / escaped), step physics + collisions,
// and hand drawing to render.js / hud.js. Also stages screenshot scenes
// via ?shot=title|play|caught|escaped (same code path, no extra page).

import { VIEW, TUNING, TEXTS } from "./config.js";
import { SoundBank } from "./audio.js";
import { Input } from "./input.js";
import { World, stageFor } from "./world.js";
import { Farmer } from "./farmer.js";
import { Renderer } from "./render.js";
import { Hud } from "./hud.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const renderer = new Renderer(ctx);
const hud = new Hud(ctx);
const sounds = new SoundBank();
const input = new Input(canvas);
const world = new World();
const farmer = new Farmer();

const MODES = { TITLE: "title", PLAY: "play", PAUSED: "paused", CAUGHT: "caught", ESCAPED: "escaped" };

const state = {
  mode: MODES.TITLE,
  score: 0,
  distanceM: 0,
  lives: TUNING.startLives,
  corn: 0,
  best: 0,
  runsPlayed: 0,
  newBest: false,
  turkeyY: VIEW.GROUND_Y,
  turkeyVy: 0,
  jumping: false,
  ducking: false,
  hidden: false,
  hiddenMsg: 0,
  runPhase: 0,
  invulnerable: 0,
  stumble: 0,
  hurtFlash: 0,
  frame: 0,
  muted: false,
  gobbleTimer: 0,
  frozen: false, // set only by ?shot=play: holds one composed frame for the screenshot
};

function turkeyBox() {
  const h = state.ducking ? 26 : 44;
  return { x: TUNING.turkeyX - 18, y: state.turkeyY - h, w: 44, h };
}

function resetRun() {
  world.reset();
  farmer.reset();
  state.score = 0;
  state.distanceM = 0;
  state.lives = TUNING.startLives;
  state.corn = 0;
  state.newBest = false;
  state.turkeyY = VIEW.GROUND_Y;
  state.turkeyVy = 0;
  state.jumping = false;
  state.ducking = false;
  state.hidden = false;
  state.hiddenMsg = 0;
  state.invulnerable = 0;
  state.stumble = 0;
  state.hurtFlash = 0;
  state.frozen = false;
  state.mode = MODES.PLAY;
}

function endRun(won) {
  state.runsPlayed++;
  state.newBest = state.score > state.best;
  if (state.newBest) state.best = state.score;
  state.mode = won ? MODES.ESCAPED : MODES.CAUGHT;
  if (won) sounds.escaped();
  else sounds.caught();
}

function hurt(loseLife, gapLoss) {
  if (state.invulnerable > 0) return;
  state.hurtFlash = 14;
  state.stumble = TUNING.stumbleFrames;
  farmer.gainGround(gapLoss);
  if (loseLife) {
    state.lives--;
    sounds.burn();
  } else {
    sounds.stumble();
  }
  state.invulnerable = TUNING.invulnerableFrames;
  if (state.lives <= 0 || farmer.caught) endRun(false);
}

function stepPlay() {
  const stage = stageFor(state.distanceM);
  const difficulty = state.distanceM / TUNING.escapeDistanceM;
  const speed = (TUNING.baseSpeed + stage.speedBonus + difficulty * TUNING.speedPerKm)
    * (state.stumble > 0 ? 0.55 : 1);
  state.frame++;
  state.runPhase += 0.22 + speed * 0.02;

  // Input: jump + duck.
  if (input.consumeJump() && !state.jumping && state.turkeyY >= VIEW.GROUND_Y) {
    state.turkeyVy = TUNING.jumpVelocity;
    state.jumping = true;
    state.ducking = false;
    sounds.jump();
  }
  state.ducking = input.duckHeld && !state.jumping;

  // Turkey vertical physics.
  if (state.jumping) {
    state.turkeyVy += TUNING.gravity;
    state.turkeyY += state.turkeyVy;
    if (state.turkeyY >= VIEW.GROUND_Y) {
      state.turkeyY = VIEW.GROUND_Y;
      state.turkeyVy = 0;
      state.jumping = false;
    }
  }

  // World + farmer advance.
  world.update(speed, state.distanceM, difficulty);
  const stumbleNow = state.stumble > 0;
  const events = farmer.update(stumbleNow, state.hidden, speed);
  if (events.includes("spotted")) sounds.spotted();
  if (state.stumble > 0) state.stumble--;
  if (state.invulnerable > 0) state.invulnerable--;
  if (state.hurtFlash > 0) state.hurtFlash--;
  if (state.hiddenMsg > 0) state.hiddenMsg--;

  // Distance + score from running (score stays a float internally;
  // the HUD floors it for display).
  const meters = speed * 0.045;
  state.distanceM += meters;
  state.score += meters * TUNING.meterScore;

  // Corn pickup.
  const tb = turkeyBox();
  for (const c of world.corns) {
    if (!c.taken && Math.abs(c.x - (TUNING.turkeyX + 6)) < 26 && Math.abs(c.y - (state.turkeyY - 30)) < 40) {
      c.taken = true;
      state.corn++;
      state.score += TUNING.cornScore;
      sounds.corn();
    }
  }

  // Obstacle collisions.
  state.hidden = false;
  for (const o of world.obstacles) {
    if (o.hit || o.x > VIEW.W || o.x + o.w < 0) continue;
    const overlap = World.overlaps(tb, o);
    if (o.kind === "hay") {
      if (overlap && state.ducking) {
        state.hidden = true;
        state.hiddenMsg = 50;
        sounds.hide();
      } else if (overlap && !o.passed) {
        o.passed = true;
        hurt(false, TUNING.stumbleGapLoss);
      }
    } else if (overlap) {
      if (o.kind === "oven" || o.kind === "fence") {
        if (!o.passed) {
          o.passed = true;
          hurt(o.kind === "oven", o.kind === "oven" ? TUNING.burnGapLoss : TUNING.stumbleGapLoss);
        }
      }
    } else if (o.x + o.w < tb.x && !o.passed) {
      o.passed = true;
      state.score += 5; // cleared cleanly
    }
  }

  // Falling / swinging knives.
  for (const k of world.knives) {
    const kb = { x: k.x - 8, y: k.y - 12, w: 16, h: 48 };
    if (World.overlaps(tb, kb)) {
      k.y = VIEW.GROUND_Y + 100; // remove after a hit
      hurt(true, TUNING.burnGapLoss);
    }
  }

  // The farmer catches the turkey.
  if (farmer.caught) { endRun(false); return; }

  // Escape!
  if (state.distanceM >= TUNING.escapeDistanceM) { endRun(true); return; }

  // Occasional gobble for charm.
  state.gobbleTimer--;
  if (state.gobbleTimer <= 0) {
    state.gobbleTimer = 420 + Math.floor(Math.random() * 300);
    sounds.gobble();
  }
}

function draw() {
  // Escaped = the forest: green freedom backdrop instead of the kitchen.
  const stage = state.mode === MODES.ESCAPED
    ? { id: "forest", name: "FOREST", skyTop: "#1e4d2b", skyBottom: "#7ac74f",
        ground: "#3d6b2a", groundTop: "#5a8a3a", hill: "#2a5a2e", accent: "#7ac74f" }
    : stageFor(state.distanceM);
  renderer.background(stage, world.scrollPx, state.distanceM);
  renderer.leaves(world.leaves);
  for (const o of world.obstacles) renderer.obstacle(o);
  for (const c of world.corns) if (!c.taken) renderer.corn(c);
  for (const k of world.knives) renderer.knife(k);

  // Farmer (behind) then turkey.
  const fx = farmer.x;
  if (state.mode !== MODES.TITLE) {
    renderer.farmer(fx, VIEW.GROUND_Y, {
      anim: farmer.anim, mood: farmer.mood, searching: farmer.mood === "SEARCH",
    });
  }
  if (state.mode !== MODES.TITLE) {
    renderer.turkey(TUNING.turkeyX, state.turkeyY, {
      ducking: state.ducking,
      panicked: farmer.spotted,
      flash: state.invulnerable > 0 && (state.frame % 6 < 3),
      runPhase: state.runPhase,
      hidden: state.hidden,
    });
  } else {
    // Title screen: turkey + farmer stand left of the panel (drawn after
    // the panel below, so they stay visible instead of hiding behind it).
  }

  if (state.hurtFlash > 0) renderer.hurtFlash(state.hurtFlash / 14 * 0.35);

  if (state.mode === MODES.PLAY || state.mode === MODES.PAUSED) {
    hud.bar({
      score: state.score, distanceM: Math.floor(state.distanceM),
      lives: state.lives, stageName: stage.name, best: state.best,
      farmerGap: farmer.gap, spotted: farmer.spotted,
      hiddenMsg: state.hiddenMsg, muted: state.muted,
    });
  }
  if (state.mode === MODES.TITLE) {
    hud.title(state.best, state.runsPlayed);
    renderer.farmer(52, VIEW.GROUND_Y, {
      anim: state.frame * 0.08, mood: "CHASE", searching: false,
    });
    renderer.turkey(132, VIEW.GROUND_Y, {
      ducking: false, panicked: false, flash: false,
      runPhase: state.frame * 0.05, hidden: false,
    });
  }
  if (state.mode === MODES.PAUSED) hud.pause();
  if (state.mode === MODES.CAUGHT) hud.end(state, false);
  if (state.mode === MODES.ESCAPED) hud.end(state, true);
}

function inBox(click, x, y, w, h) {
  return click.x >= x && click.x <= x + w && click.y >= y && click.y <= y + h;
}

function handleClicks() {
  for (const click of input.consumeClicks()) {
    sounds.ensure();
    if (state.mode === MODES.TITLE && inBox(click, 400, 398, 240, 56)) {
      sounds.click();
      resetRun();
    } else if ((state.mode === MODES.CAUGHT || state.mode === MODES.ESCAPED)
      && inBox(click, 360, 372, 240, 56)) {
      sounds.click();
      resetRun();
    } else if (state.mode === MODES.PLAY) {
      if (inBox(click, 760, 10, 34, 32)) { state.mode = MODES.PAUSED; }
      else if (inBox(click, 800, 10, 34, 32)) {
        state.muted = sounds.toggleMute();
      }
    } else if (state.mode === MODES.PAUSED) {
      state.mode = MODES.PLAY;
    }
  }
}

input.onPause = () => {
  if (state.mode === MODES.PLAY) state.mode = MODES.PAUSED;
  else if (state.mode === MODES.PAUSED) state.mode = MODES.PLAY;
};
input.onMute = () => { state.muted = sounds.toggleMute(); };
input.onAnyKey = (key) => {
  sounds.ensure();
  if (key === "Enter") {
    if (state.mode === MODES.TITLE || state.mode === MODES.CAUGHT || state.mode === MODES.ESCAPED) {
      resetRun();
    }
  }
  if ((key === "r" || key === "R") && (state.mode === MODES.PLAY || state.mode === MODES.PAUSED)) {
    resetRun();
  }
};

function loop() {
  handleClicks();
  if (state.mode === MODES.PLAY && !state.frozen) stepPlay();
  else state.frame++;
  draw();
  requestAnimationFrame(loop);
}

// ---- screenshot staging: ?shot=title|play|caught|escaped ----
// Same code path as real play; only the starting state is pre-set.
function stageShot(kind) {
  if (kind === "play") {
    resetRun();
    state.distanceM = 432;
    state.score = 1450;
    state.corn = 12;
    state.best = 1200; // a previous run's best, so the HUD reads naturally
    farmer.gap = 118; // farmer close: SPOTTED pressure visible
    farmer.spotted = true;
    farmer.mood = "CORNER";
    // Frozen frame: the composed scene holds still for the screenshot,
    // rendered by the same play code path (HUD, farmer, hazards all live).
    state.frozen = true;
    world.obstacles.push(
      { kind: "oven", x: 560, y: VIEW.GROUND_Y - 74, w: 86, h: 74, passed: false, hit: false },
      { kind: "fence", x: 760, y: VIEW.GROUND_Y - 58, w: 34, h: 58, passed: false, hit: false },
      { kind: "hay", x: 880, y: VIEW.GROUND_Y - 52, w: 78, h: 52, passed: false, hit: false },
    );
    world.knives.push({ x: 640, y: 120, vy: 6, landed: false, swing: false });
    world.corns.push(
      { x: 480, y: VIEW.GROUND_Y - 130, taken: false, bob: 0 },
      { x: 514, y: VIEW.GROUND_Y - 140, taken: false, bob: 1 },
      { x: 548, y: VIEW.GROUND_Y - 130, taken: false, bob: 2 },
    );
    state.turkeyVy = -6;
    state.jumping = true;
    state.turkeyY = VIEW.GROUND_Y - 46;
  } else if (kind === "caught") {
    resetRun();
    state.score = 1280;
    state.distanceM = 512;
    state.corn = 9;
    state.lives = 1;
    farmer.gap = 0;
    endRun(false);
  } else if (kind === "escaped") {
    resetRun();
    state.score = 2310;
    state.distanceM = 1000;
    state.corn = 24;
    state.lives = 2;
    endRun(true);
  }
  // Title is the default mode; nothing to stage.
}

const shot = new URLSearchParams(window.location.search).get("shot");
if (shot) stageShot(shot);

draw();
requestAnimationFrame(loop);
