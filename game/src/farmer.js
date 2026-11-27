// farmer.js — the farmer AI. One job: chase, search, and corner the turkey.
// The farmer is always behind the turkey; his gap (in px) is the real
// pressure gauge of the game. Stumbles shrink it, hiding grows it.

import { TUNING } from "./config.js";

export const FARMER_MOODS = {
  CHASE: "CHASE",     // closing in, turkey visible
  SEARCH: "SEARCH",   // lost the trail (turkey hid in hay) — scans around
  CORNER: "CORNER",   // very close: lunges, turkey is SPOTTED
};

export class Farmer {
  constructor() { this.reset(); }

  reset() {
    this.gap = TUNING.farmerStartGap; // px behind the turkey
    this.mood = FARMER_MOODS.CHASE;
    this.searchTimer = 0;
    this.lungeTimer = 0;
    this.anim = 0;
    this.spotted = false;
  }

  get x() { return TUNING.turkeyX - this.gap - 52; }

  // Called every frame while playing. Returns events: ["spotted"] etc.
  update(turkeyStumbled, turkeyHidden, speed) {
    const events = [];
    this.anim += 0.18 + speed * 0.012;

    if (turkeyHidden) {
      this.gap = Math.min(TUNING.farmerMaxGap, this.gap + TUNING.hideGapGain / 40);
      this.mood = FARMER_MOODS.SEARCH;
      this.searchTimer = 50;
    } else if (this.searchTimer > 0) {
      this.searchTimer--;
      this.gap += 0.55; // farmer wanders, loses ground while searching
      if (this.searchTimer === 0) this.mood = FARMER_MOODS.CHASE;
    } else {
      // Clean running: the farmer slowly loses ground...
      this.gap += 0.12;
      // ...unless the turkey just stumbled, then he surges.
      if (turkeyStumbled) this.gap -= TUNING.stumbleGapLoss;
      if (this.mood === FARMER_MOODS.CORNER) {
        this.lungeTimer--;
        this.gap -= 0.9;
        if (this.lungeTimer <= 0) this.mood = FARMER_MOODS.CHASE;
      }
    }

    if (this.gap < TUNING.spottedGap && !this.spotted) {
      this.spotted = true;
      this.mood = FARMER_MOODS.CORNER;
      this.lungeTimer = 45;
      events.push("spotted");
    }
    if (this.gap >= TUNING.spottedGap + 40) this.spotted = false;

    this.gap = Math.max(-10, Math.min(TUNING.farmerMaxGap, this.gap));
    return events;
  }

  loseGround(px) { this.gap = Math.min(TUNING.farmerMaxGap, this.gap + px); }
  gainGround(px) { this.gap = Math.max(-10, this.gap - px); }
  get caught() { return this.gap <= TUNING.farmerCatchGap; }
}
