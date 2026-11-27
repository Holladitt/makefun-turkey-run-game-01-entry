// world.js — the scrolling world: stages, obstacle/corn spawning,
// falling knives, leaves, and collision tests. One job: what is out there.

import { STAGES, HAZARD_DEFS, VIEW } from "./config.js";

export function stageFor(distanceM) {
  let s = STAGES[0];
  for (const st of STAGES) if (distanceM >= st.fromM) s = st;
  return s;
}

export class World {
  constructor() {
    this.reset();
  }

  reset() {
    this.obstacles = []; // {kind, x, y, w, h, passed, hit}
    this.corns = [];     // {x, y, taken, bob}
    this.knives = [];    // falling knives {x, y, vy, landed}
    this.leaves = [];    // ambient autumn leaves {x, y, vx, vy, size, rot}
    this.spawnInPx = 260;
    this.knifeInPx = 520;
    this.scrollPx = 0;
    for (let i = 0; i < 26; i++) {
      this.leaves.push({
        x: Math.random() * VIEW.W, y: Math.random() * VIEW.H * 0.6,
        vx: 0.4 + Math.random() * 0.7, vy: 0.5 + Math.random() * 0.9,
        size: 5 + Math.random() * 7, rot: Math.random() * 6.28,
        hue: ["#e2703a", "#f7b733", "#c94f2e", "#d8a24a"][i % 4],
      });
    }
  }

  // Advance the world by `speed` px. Returns newly spawned hazard kinds.
  update(speed, distanceM, difficulty) {
    this.scrollPx += speed;
    const stage = stageFor(distanceM);
    const spawned = [];

    // Ground obstacles + corn.
    this.spawnInPx -= speed;
    if (this.spawnInPx <= 0) {
      this.spawnInPx = stage.spawnEveryPx * (0.85 + Math.random() * 0.5);
      const kind = stage.hazards[Math.floor(Math.random() * stage.hazards.length)];
      const def = HAZARD_DEFS[kind];
      const x = VIEW.W + 40;
      if (kind === "knife") {
        // Knives fall from the sky in every stage; kitchen also swings them.
        this.knives.push({ x: x + 60, y: -30, vy: 5 + difficulty * 1.2, landed: false, swing: stage.id === "kitchen" });
      } else {
        this.obstacles.push({ kind, x, y: VIEW.GROUND_Y - def.h, w: def.w, h: def.h, passed: false, hit: false });
      }
      spawned.push(kind);
      // Corn trail above / between hazards, about half the time.
      if (Math.random() < 0.55) {
        const n = 3 + Math.floor(Math.random() * 3);
        const baseY = VIEW.GROUND_Y - 120 - Math.random() * 60;
        for (let i = 0; i < n; i++) {
          this.corns.push({ x: x + 120 + i * 34, y: baseY + Math.sin(i * 0.9) * 14, taken: false, bob: Math.random() * 6 });
        }
      }
    }

    // Extra falling knives in the kitchen stage.
    this.knifeInPx -= speed;
    if (this.knifeInPx <= 0 && stage.id === "kitchen") {
      this.knifeInPx = 420 + Math.random() * 260;
      this.knives.push({ x: VIEW.W + 30 + Math.random() * 200, y: -30, vy: 6 + difficulty, landed: false, swing: false });
    }

    // Move everything left.
    for (const o of this.obstacles) o.x -= speed;
    for (const c of this.corns) { c.x -= speed; c.bob += 0.08; }
    for (const k of this.knives) {
      if (k.swing) { k.x -= speed * 0.6; k.y = 40 + Math.sin(this.scrollPx / 90 + k.x / 160) * 46; }
      else { k.x -= speed; k.y += k.vy; if (k.y >= VIEW.GROUND_Y - 10) { k.y = VIEW.GROUND_Y - 10; k.landed = true; } }
    }
    for (const l of this.leaves) {
      l.x -= l.vx + speed * 0.12; l.y += l.vy; l.rot += 0.02;
      if (l.y > VIEW.H) { l.y = -10; l.x = VIEW.W + Math.random() * 60; }
      if (l.x < -20) { l.x = VIEW.W + 10; l.y = Math.random() * VIEW.H * 0.5; }
    }

    this.obstacles = this.obstacles.filter((o) => o.x > -140);
    this.corns = this.corns.filter((c) => c.x > -40 && !c.taken);
    this.knives = this.knives.filter((k) => k.x > -60 && !(k.landed && k.y >= VIEW.GROUND_Y - 10 && this.scrollPx % 1 === 0 && k.x < -40));
    return spawned;
  }

  // AABB overlap between the turkey box and an obstacle box.
  static overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }
}
