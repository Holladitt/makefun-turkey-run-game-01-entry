// GOBBLE RUN — the world: a fixed, seeded 1000 m course.
// The layout is generated once from a seed, so every run plays the same
// course and a fair run is always winnable. Hazards are placed by stage:
// farmyard fences and ovens, barn ovens and knives, kitchen knives and
// ovens, woods bear traps. The first 100 m have no falling knives and the
// first hazard sits at 45 m, so a player who does nothing survives the
// opening seconds and learns the game before it bites.
import { CONFIG, stageIndexAt } from './config.js';

// Small deterministic PRNG (mulberry32) so the course never changes.
function rngFrom(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class World {
  constructor(seed) {
    this.seed = seed;
    this.hazards = []; // { kind: 'fence'|'oven'|'knife'|'trap', d, w, state, t, warned }
    this.haystacks = []; // { d, used }
    this.corns = []; // { d, air, taken }
    this.build();
  }

  build() {
    const rand = rngFrom(this.seed);
    // --- hazards, walking from 45 m to the finish ---
    let d = 45;
    while (d < CONFIG.totalDistance - 30) {
      const stage = stageIndexAt(d);
      // Wide spacing in the opening stretch: a player who does nothing
      // must survive at least 12 seconds before the third hit ends the run.
      const gap = d < 120 ? 30 + rand() * 8 : Math.max(17, 27 - stage * 2.5) + rand() * 9;
      const roll = rand();
      let kind = 'fence';
      if (stage === 0) kind = roll < 0.62 ? 'fence' : 'oven';
      else if (stage === 1) kind = roll < 0.4 ? 'fence' : roll < 0.78 ? 'oven' : 'knife';
      else if (stage === 2) kind = roll < 0.3 ? 'fence' : roll < 0.62 ? 'oven' : 'knife';
      else kind = roll < 0.3 ? 'fence' : roll < 0.58 ? 'trap' : roll < 0.8 ? 'oven' : 'knife';
      if (kind === 'knife' && d < CONFIG.knifeSafeFirstMeters) kind = 'fence';
      if (kind === 'oven' && d < 80) kind = 'fence';
      if (kind === 'trap' && d < 760) kind = 'fence';
      const width = kind === 'oven' ? 3.0 : kind === 'trap' ? 1.6 : 1.2;
      this.hazards.push({ kind, d, w: width, state: 'idle', t: 0, warned: false, hit: false });
      d += gap;
    }
    // --- haystacks: hiding spots, roughly one every 90 m from 40 m ---
    for (let hd = 40; hd < CONFIG.totalDistance - 20; hd += 88 + rand() * 20) {
      this.haystacks.push({ d: hd, used: false });
    }
    // --- corn: little lines of three, alternating ground and air ---
    let air = false;
    for (let cd = 24; cd < CONFIG.totalDistance - 10; cd += 23 + rand() * 7) {
      for (let k = 0; k < 3; k++) this.corns.push({ d: cd + k * 1.4, air, taken: false });
      air = !air;
    }
  }

  // Everything the turkey could reach in the next `ahead` meters.
  ahead(distance, ahead) {
    return {
      hazards: this.hazards.filter((h) => h.d >= distance - 1 && h.d <= distance + ahead),
      haystacks: this.haystacks.filter((h) => h.d >= distance - 1 && h.d <= distance + ahead),
      corns: this.corns.filter((c) => !c.taken && c.d >= distance - 1 && c.d <= distance + ahead),
    };
  }

  nearestHaystack(distance) {
    let best = null;
    for (const h of this.haystacks) {
      if (Math.abs(h.d - distance) < 2.2) { best = h; break; }
    }
    return best;
  }
}
