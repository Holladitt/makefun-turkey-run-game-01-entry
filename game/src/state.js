// GOBBLE RUN — game state and the main loop.
// Owns the run: distance, score, lives, stamina, hiding, hazards, the
// farmer, stage banners and end screens. Rendering lives in render.js;
// this file only decides what happens, never how it looks.
import { CONFIG, stageAt, stageIndexAt } from './config.js';
import { World } from './world.js';
import { Farmer } from './farmer.js';

export class Game {
  constructor(sound) {
    this.sound = sound;
    this.screen = 'title'; // 'title' | 'playing' | 'paused' | 'caught' | 'escaped'
    this.world = new World(20261128);
    this.farmer = new Farmer();
    this.bestScore = 0;
    this.bestDistance = 0;
    try {
      this.bestScore = Number(localStorage.getItem('gobble-best-score') || 0);
      this.bestDistance = Number(localStorage.getItem('gobble-best-distance') || 0);
    } catch { /* private mode: session memory only */ }
    this.resetRun();
    this.autopilot = false;
    this.runTime = 0;
    this.particles = [];
    this.floaters = []; // floating "+50" texts
    this.flash = 0; // red hit flash, 0..1
    this.banner = null; // { text, sub, t }
    this.bannerT = 0;
    this.spottedT = 0;
    this.hideWarnT = 0;
  }

  resetRun() {
    this.world = new World(20261128);
    this.farmer = new Farmer();
    this.distance = 0;
    this.score = 0;
    this.cornCount = 0;
    this.combo = 0;
    this.lives = CONFIG.lives;
    this.stamina = CONFIG.staminaMax;
    this.sprinting = false;
    this.turkeyY = 0; // px above the ground (0 = on the ground)
    this.turkeyVy = 0;
    this.hidden = false;
    this.hideTime = 0;
    this.hideHaystack = null;
    this.invuln = 0;
    this.runTime = 0;
    this.particles = [];
    this.floaters = [];
    this.flash = 0;
    this.stageIndex = 0;
    this.spottedT = 0;
    this.hideWarnT = 0;
    this.endReason = '';
    this.showBanner('STAGE 1', 'THE FARMYARD', 2.6);
  }

  start() {
    this.resetRun();
    this.screen = 'playing';
  }

  restart() {
    this.start();
  }

  showBanner(text, sub, seconds) {
    this.banner = { text, sub };
    this.bannerT = seconds;
  }

  get stage() { return stageAt(this.distance); }
  get speed() { return this.sprinting ? CONFIG.sprintSpeed : CONFIG.baseSpeed; }

  jump() {
    if (this.screen !== 'playing' || this.hidden) return;
    if (this.turkeyY === 0) {
      this.turkeyVy = CONFIG.jumpVelocity;
      this.sound.jump();
    }
  }

  toggleHide() {
    if (this.screen !== 'playing') return;
    if (this.hidden) {
      this.hidden = false;
      this.hideHaystack = null;
      return;
    }
    const hay = this.world.nearestHaystack(this.distance);
    if (hay && this.turkeyY === 0) {
      this.hidden = true;
      this.hideTime = 0;
      this.hideHaystack = hay;
      this.sound.hide();
    }
  }

  // The autopilot plays the same loop a human plays: it only presses the
  // same buttons (jump / hide / sprint) a player could press.
  autoPilot(dt) {
    if (this.screen !== 'playing') return;
    const ahead = this.world.ahead(this.distance, 9);
    // Jump over the nearest ground hazard in range.
    for (const h of ahead.hazards) {
      const dist = h.d - this.distance;
      if (h.kind === 'knife') continue; // knives are handled below
      if (dist > 0.4 && dist < 3.0 && this.turkeyY === 0 && !this.hidden) {
        this.jump();
        break;
      }
    }
    // Knives: jump late, so the turkey is still in the air when the
    // blade lands (jumping at the first warning lands you on the spot
    // exactly when the knife does).
    for (const h of ahead.hazards) {
      if (h.kind !== 'knife' || h.state !== 'falling') continue;
      if (h.t < 0.5 && this.turkeyY === 0 && !this.hidden) {
        this.jump();
        break;
      }
    }
    // Hide when the farmer is close and a haystack is at our feet.
    if (!this.hidden && this.farmer.gap < 9 && this.world.nearestHaystack(this.distance) && this.turkeyY === 0) {
      this.toggleHide();
    }
    if (this.hidden && this.hideTime > 2.2) this.toggleHide();
    // Sprint when the farmer is breathing down our neck and we can afford it.
    this.sprinting = this.farmer.gap < 7.5 && this.stamina > 25 && !this.hidden;
  }

  update(dt) {
    if (this.screen !== 'playing') return;
    dt = Math.min(dt, 0.05);
    if (this.autopilot) this.autoPilot(dt);

    // --- stamina ---
    if (this.sprinting && this.stamina > 0) {
      this.stamina = Math.max(0, this.stamina - CONFIG.staminaDrain * dt);
      if (this.stamina === 0) this.sprinting = false;
    } else {
      this.sprinting = false;
      this.stamina = Math.min(CONFIG.staminaMax, this.stamina + CONFIG.staminaRegen * dt);
    }

    // --- move ---
    if (!this.hidden) this.distance += this.speed * dt;
    this.distance = Math.min(this.distance, CONFIG.totalDistance);

    // --- vertical physics ---
    if (this.turkeyY > 0 || this.turkeyVy !== 0) {
      this.turkeyVy += CONFIG.gravity * dt;
      this.turkeyY -= this.turkeyVy * dt;
      if (this.turkeyY <= 0) { this.turkeyY = 0; this.turkeyVy = 0; }
    }

    // --- stage changes ---
    const si = stageIndexAt(this.distance);
    if (si !== this.stageIndex) {
      this.stageIndex = si;
      const st = this.stage;
      this.showBanner(`STAGE ${si + 1}`, st.name, 2.6);
      this.sound.stage();
    }

    // --- hiding clock ---
    if (this.hidden) {
      this.hideTime += dt;
      if (this.hideTime > CONFIG.hideSafeSeconds) this.hideWarnT = 0.5;
    }

    // --- farmer ---
    this.farmer.update(dt, {
      speed: this.hidden ? 0 : this.speed,
      hidden: this.hidden,
      distance: this.distance,
      haystackD: this.hideHaystack ? this.hideHaystack.d : null,
    });
    if (this.farmer.close && !this.hidden && this.spottedT <= 0) {
      this.spottedT = 1.1;
      this.sound.spotted();
    }

    // --- knives: arm, warn, land ---
    for (const h of this.world.hazards) {
      if (h.kind !== 'knife') continue;
      const dist = h.d - this.distance;
      if (h.state === 'idle' && dist < 7.5 && dist > 0) {
        h.state = 'falling';
        h.t = CONFIG.knifeTelegraphSeconds;
        this.sound.knifeWarn();
      }
      if (h.state === 'falling') {
        h.t -= dt;
        if (h.t <= 0) {
          h.state = 'landed';
          h.t = 1.1; // the blade sticks in the dirt briefly
          if (!this.hidden && this.turkeyY === 0 && Math.abs(this.distance - h.d) < 1.1 && this.invuln <= 0) {
            this.hit('A carving knife pinned your tail feathers!');
          }
        }
      } else if (h.state === 'landed') {
        h.t -= dt;
        if (h.t <= 0) h.state = 'done';
      }
    }

    // --- ground hazards: fences, ovens, bear traps ---
    if (!this.hidden && this.invuln <= 0) {
      for (const h of this.world.hazards) {
        if (h.kind === 'knife' || h.hit) continue;
        const half = h.w / 2;
        if (Math.abs(this.distance - h.d) < half + 0.35 && this.turkeyY < 46) {
          h.hit = true;
          const names = {
            fence: 'You crashed through a fence!',
            oven: 'The oven singed your tail!',
            trap: 'A bear trap snapped shut on your foot!',
          };
          this.hit(names[h.kind] || 'Ouch!');
          break;
        }
      }
    }

    // --- corn ---
    for (const c of this.world.corns) {
      if (c.taken) continue;
      if (Math.abs(this.distance - c.d) < 0.9) {
        const airOk = c.air ? this.turkeyY > 40 : this.turkeyY < 60;
        if (airOk && !this.hidden) {
          c.taken = true;
          this.cornCount += 1;
          this.combo = Math.min(this.combo + 1, 8);
          const gain = CONFIG.cornScore + (this.combo - 1) * 10;
          this.score += gain;
          this.floaters.push({ x: this.distance, y: this.turkeyY + 90, text: `+${gain}`, t: 0.9 });
          this.burstCorn();
          this.sound.corn();
        }
      }
    }

    // --- score from distance ---
    this.score = Math.max(this.score, Math.floor(this.distance) * CONFIG.distanceScorePerMeter + this.cornCount * CONFIG.cornScore);

    // --- timers ---
    if (this.invuln > 0) this.invuln -= dt;
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 2.2);
    if (this.bannerT > 0) this.bannerT -= dt;
    if (this.spottedT > 0) this.spottedT -= dt;
    if (this.hideWarnT > 0) this.hideWarnT -= dt;
    for (const p of this.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; p.t -= dt; }
    this.particles = this.particles.filter((p) => p.t > 0);
    for (const f of this.floaters) { f.t -= dt; f.y += 30 * dt; }
    this.floaters = this.floaters.filter((f) => f.t > 0);

    // --- endings ---
    if (this.distance >= CONFIG.totalDistance) {
      this.finishEscaped();
      return;
    }
    if (this.farmer.caught || this.lives <= 0) {
      this.finishCaught(this.farmer.caught ? 'The farmer grabbed you!' : 'Out of lives — the farmer caught up!');
    }
  }

  burstCorn() {
    for (let i = 0; i < 10; i++) {
      this.particles.push({
        x: 0, y: 0, // set in render from the turkey position; drift only
        vx: (Math.random() - 0.5) * 260, vy: -120 - Math.random() * 180,
        t: 0.7, color: ['#ffd23e', '#ff9f1c', '#fff3b0'][i % 3],
      });
    }
  }

  hit(message) {
    this.lives -= 1;
    this.combo = 0;
    this.invuln = CONFIG.invulnerableSeconds;
    this.flash = 1;
    this.farmer.stumble(3);
    this.endReason = message;
    this.sound.hit();
  }

  finishCaught(reason) {
    this.screen = 'caught';
    this.endReason = reason || this.endReason || 'The farmer caught you!';
    this.saveBest();
    this.sound.caught();
  }

  finishEscaped() {
    this.screen = 'escaped';
    this.score += 500; // freedom bonus
    this.saveBest();
    this.sound.escaped();
  }

  saveBest() {
    if (this.score > this.bestScore) this.bestScore = this.score;
    if (this.distance > this.bestDistance) this.bestDistance = Math.floor(this.distance);
    try {
      localStorage.setItem('gobble-best-score', String(this.bestScore));
      localStorage.setItem('gobble-best-distance', String(this.bestDistance));
    } catch { /* session memory only */ }
  }

  togglePause() {
    if (this.screen === 'playing') this.screen = 'paused';
    else if (this.screen === 'paused') this.screen = 'playing';
  }
}
