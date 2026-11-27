// hud.js — HUD bar, title screen, pause, and both end screens.
// One job: everything drawn on top of the world that tells the player
// the state of the run. All text is large and high-contrast so it reads
// even when a screenshot is shrunk.

import { VIEW, TEXTS, TUNING } from "./config.js";

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(43, 26, 14, 0.82)";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = "#f7b733";
  ctx.lineWidth = 3;
  ctx.stroke();
}

export class Hud {
  constructor(ctx) { this.ctx = ctx; }

  // Top bar during a run: score, distance, lives, stage, best.
  bar(state) {
    const ctx = this.ctx;
    ctx.fillStyle = "rgba(43, 26, 14, 0.78)";
    ctx.fillRect(0, 0, VIEW.W, 52);
    ctx.fillStyle = "#f7b733";
    ctx.font = "bold 22px Trebuchet MS, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("SCORE " + Math.floor(state.score), 16, 34);
    ctx.fillStyle = "#fff";
    ctx.fillText(state.distanceM + " m", 260, 34);
    ctx.fillStyle = "#f3d9a4";
    ctx.font = "bold 18px Trebuchet MS, sans-serif";
    ctx.fillText(state.stageName, 420, 32);
    // Lives as drumsticks.
    for (let i = 0; i < TUNING.startLives; i++) {
      const x = 600 + i * 34;
      ctx.fillStyle = i < state.lives ? "#e2703a" : "rgba(255,255,255,0.25)";
      ctx.beginPath(); ctx.ellipse(x, 26, 11, 8, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i < state.lives ? "#f3d9a4" : "rgba(255,255,255,0.25)";
      ctx.beginPath(); ctx.ellipse(x + 12, 30, 4, 4, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#f3d9a4";
    ctx.font = "bold 16px Trebuchet MS, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("BEST " + Math.floor(state.best), 940, 32);
    ctx.textAlign = "left";
    // Pause + mute buttons (mouse targets, drawn as boxes).
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.beginPath(); ctx.roundRect(760, 10, 34, 32, 6); ctx.fill();
    ctx.beginPath(); ctx.roundRect(800, 10, 34, 32, 6); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 18px Trebuchet MS, sans-serif";
    ctx.fillText("II", 770, 33);
    ctx.fillText(state.muted ? "X" : "♪", 810, 33);
    // Farmer gap meter: how close is he?
    const gapFrac = Math.max(0, Math.min(1, state.farmerGap / TUNING.farmerMaxGap));
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(16, 58, 220, 12);
    ctx.fillStyle = gapFrac > 0.45 ? "#7a9b3f" : gapFrac > 0.2 ? "#f7b733" : "#c0392b";
    ctx.fillRect(16, 58, 220 * gapFrac, 12);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 13px Trebuchet MS, sans-serif";
    ctx.fillText("FARMER DISTANCE", 244, 69);
    if (state.spotted) {
      ctx.fillStyle = "#c0392b";
      ctx.font = "bold 30px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("SPOTTED!", VIEW.W / 2, 120);
      ctx.textAlign = "left";
    }
    if (state.hiddenMsg > 0) {
      ctx.fillStyle = "#7a9b3f";
      ctx.font = "bold 24px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("HIDDEN IN THE HAY — HE LOST YOU!", VIEW.W / 2, 120);
      ctx.textAlign = "left";
    }
  }

  title(best, runsPlayed) {
    const ctx = this.ctx;
    ctx.fillStyle = "rgba(43, 26, 14, 0.45)";
    ctx.fillRect(0, 0, VIEW.W, VIEW.H);
    panel(ctx, 200, 56, 640, 428);
    ctx.textAlign = "center";
    ctx.fillStyle = "#f7b733";
    ctx.font = "bold 64px Trebuchet MS, sans-serif";
    ctx.fillText(TEXTS.title, VIEW.W / 2 + 40, 140);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 26px Trebuchet MS, sans-serif";
    ctx.fillText(TEXTS.subtitle, VIEW.W / 2 + 40, 178);
    ctx.fillStyle = "#f3d9a4";
    ctx.font = "18px Trebuchet MS, sans-serif";
    TEXTS.howTo.forEach((line, i) => ctx.fillText(line, VIEW.W / 2 + 40, 222 + i * 28));
    ctx.fillStyle = "#7a9b3f";
    ctx.font = "bold 17px Trebuchet MS, sans-serif";
    ctx.fillText("3 STAGES: FARMYARD 0–300 m · BARN 300–700 m · KITCHEN 700–1000 m", VIEW.W / 2 + 40, 352);
    ctx.fillStyle = "#e2703a";
    ctx.fillText("Dangers: FENCES · HAYSTACKS · HOT OVENS · CARVING KNIVES", VIEW.W / 2 + 40, 378);
    // Start button.
    ctx.fillStyle = "#e2703a";
    ctx.beginPath(); ctx.roundRect(400, 398, 240, 56, 12); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 26px Trebuchet MS, sans-serif";
    ctx.fillText("▶  START RUN", VIEW.W / 2 + 40, 435);
    ctx.fillStyle = "#f3d9a4";
    ctx.font = "15px Trebuchet MS, sans-serif";
    if (best > 0) ctx.fillText("BEST SCORE " + best + "   ·   RUNS PLAYED " + runsPlayed, VIEW.W / 2 + 40, 468);
    else ctx.fillText("The farmer is coming. Run, turkey, run!", VIEW.W / 2 + 40, 468);
    ctx.textAlign = "left";
  }

  pause() {
    const ctx = this.ctx;
    ctx.fillStyle = "rgba(43, 26, 14, 0.6)";
    ctx.fillRect(0, 0, VIEW.W, VIEW.H);
    panel(ctx, 280, 180, 400, 160);
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff";
    ctx.font = "bold 40px Trebuchet MS, sans-serif";
    ctx.fillText("PAUSED", VIEW.W / 2, 240);
    ctx.fillStyle = "#f3d9a4";
    ctx.font = "18px Trebuchet MS, sans-serif";
    ctx.fillText("Press P or click to resume", VIEW.W / 2, 280);
    ctx.fillText("M = mute · R = restart run", VIEW.W / 2, 308);
    ctx.textAlign = "left";
  }

  // One end screen for both outcomes; `won` picks the art + copy.
  end(state, won) {
    const ctx = this.ctx;
    ctx.fillStyle = won ? "rgba(20, 60, 25, 0.55)" : "rgba(60, 16, 10, 0.55)";
    ctx.fillRect(0, 0, VIEW.W, VIEW.H);
    panel(ctx, 180, 70, 600, 400);
    ctx.textAlign = "center";
    ctx.fillStyle = won ? "#7ac74f" : "#e2703a";
    ctx.font = "bold 58px Trebuchet MS, sans-serif";
    ctx.fillText(won ? TEXTS.escapedTitle : TEXTS.caughtTitle, VIEW.W / 2, 150);
    ctx.fillStyle = "#fff";
    ctx.font = "20px Trebuchet MS, sans-serif";
    ctx.fillText(won ? TEXTS.escapedLine : TEXTS.caughtLine, VIEW.W / 2, 186);
    ctx.fillStyle = "#f7b733";
    ctx.font = "bold 30px Trebuchet MS, sans-serif";
    ctx.fillText("FINAL SCORE  " + Math.floor(state.score), VIEW.W / 2, 246);
    ctx.fillStyle = "#f3d9a4";
    ctx.font = "bold 22px Trebuchet MS, sans-serif";
    ctx.fillText("DISTANCE  " + Math.floor(state.distanceM) + " m    ·    CORN  " + state.corn, VIEW.W / 2, 284);
    ctx.fillText("BEST SCORE  " + Math.floor(state.best), VIEW.W / 2, 316);
    if (state.newBest) {
      ctx.fillStyle = "#7ac74f";
      ctx.font = "bold 20px Trebuchet MS, sans-serif";
      ctx.fillText("★ NEW BEST! ★", VIEW.W / 2, 348);
    }
    ctx.fillStyle = won ? "#7a9b3f" : "#e2703a";
    ctx.beginPath(); ctx.roundRect(360, 372, 240, 56, 12); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 24px Trebuchet MS, sans-serif";
    ctx.fillText(won ? "↻  RUN AGAIN" : "↻  TRY AGAIN", VIEW.W / 2, 408);
    ctx.fillStyle = "#f3d9a4";
    ctx.font = "15px Trebuchet MS, sans-serif";
    ctx.fillText("Click the button or press ENTER", VIEW.W / 2, 452);
    ctx.textAlign = "left";
  }
}
