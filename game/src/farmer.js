// GOBBLE RUN — the farmer: chase, search, corner.
// The farmer is a gap in meters behind the turkey, not a sprite with its
// own position math. He settles at a comfortable gap, closes in whenever
// the turkey stumbles, and sprints back up if the turkey pulls away.
// When the turkey hides in a haystack he loses the trail: he switches to
// SEARCHING, walks toward the haystack, and if he reaches it, the hiding
// spot is blown and the run ends.
import { CONFIG } from './config.js';

export class Farmer {
  constructor() {
    this.reset();
  }

  reset() {
    this.gap = CONFIG.farmerStartGap; // meters behind the turkey
    this.mode = 'chase'; // 'chase' | 'search'
    this.searchTarget = null; // haystack distance he is walking toward
    this.searchPause = 0; // seconds he stands still, confused
    this.searchTimer = 0; // seconds spent searching this haystack
    this.caught = false;
  }

  // `turkey` carries: speed (m/s), hidden (bool), distance, haystackD.
  update(dt, turkey) {
    if (this.caught) return;
    if (turkey.hidden) {
      if (this.mode !== 'search') {
        this.mode = 'search';
        this.searchTarget = turkey.haystackD;
        this.searchPause = 1.1;
        this.searchTimer = 0;
      }
      this.searchTimer += dt;
      if (this.searchPause > 0) {
        this.searchPause -= dt;
      } else if (this.searchTarget != null) {
        // Walk toward the haystack: the gap shrinks as he closes in.
        const hayGap = this.searchTarget - turkey.distance + this.gap;
        const step = 2.2 * dt;
        this.gap = Math.max(0.4, this.gap - step);
        if (hayGap - step <= 0.6 || this.searchTimer > CONFIG.hideSafeSeconds + 2.4) {
          this.caught = true; // he lifts the haystack and finds the turkey
        }
      }
      return;
    }
    if (this.mode === 'search') {
      // The turkey slipped out while he was searching: back to the chase,
      // but he kept some of the ground he gained.
      this.mode = 'chase';
      this.searchTarget = null;
    }
    // Chase: drift toward the comfort gap, surge when far behind.
    const comfort = CONFIG.farmerComfortGap;
    let closing = (this.gap - comfort) * 0.35;
    if (this.gap > 18) closing += 1.4; // he will not be left behind for long
    if (this.gap < 6) closing -= 0.35; // he eases off at point-blank range
    this.gap = Math.max(0.4, this.gap - closing * dt);
    if (this.gap <= CONFIG.farmerCatchGap) this.caught = true;
  }

  // A stumble costs ground: hazards knock the turkey toward the farmer.
  stumble(meters) {
    this.gap = Math.max(0.4, this.gap - meters);
    if (this.gap <= CONFIG.farmerCatchGap) this.caught = true;
  }

  get searching() { return this.mode === 'search'; }
  get close() { return this.gap < 7; }
}
