// render.js — all drawing. One job: paint the world, turkey, farmer,
// hazards, and backgrounds on the canvas. Pure vector art, no images.

import { VIEW, STAGES } from "./config.js";
import { stageFor } from "./world.js";

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export class Renderer {
  constructor(ctx) { this.ctx = ctx; }

  // ---- background per stage ----
  background(stage, scrollPx, distanceM) {
    const ctx = this.ctx;
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.GROUND_Y);
    g.addColorStop(0, stage.skyTop);
    g.addColorStop(1, stage.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.W, VIEW.GROUND_Y);

    // Sun / moon glow.
    ctx.fillStyle = "rgba(255, 236, 170, 0.9)";
    ellipse(ctx, 830, 84, 42, 42);
    ctx.fillStyle = "rgba(255, 236, 170, 0.25)";
    ellipse(ctx, 830, 84, 64, 64);

    // Rolling hills, parallax.
    ctx.fillStyle = stage.hill;
    for (let layer = 0; layer < 2; layer++) {
      const off = (scrollPx * (0.15 + layer * 0.2)) % 320;
      ctx.beginPath();
      ctx.moveTo(-20, VIEW.GROUND_Y);
      for (let x = -20; x <= VIEW.W + 20; x += 40) {
        const hx = x - off;
        ctx.quadraticCurveTo(hx + 20, VIEW.GROUND_Y - 46 - layer * 26, hx + 40, VIEW.GROUND_Y);
      }
      ctx.lineTo(VIEW.W + 20, VIEW.GROUND_Y);
      ctx.closePath();
      ctx.fill();
    }

    // Stage dressing: farmyard barn, barn beams, kitchen window + table.
    if (stage.id === "farmyard") this.drawBarn(ctx, 690 - ((scrollPx * 0.5) % 1400), 250);
    if (stage.id === "barn") this.drawBarnInterior(ctx);
    if (stage.id === "kitchen") this.drawKitchen(ctx, scrollPx);

    // Ground.
    ctx.fillStyle = stage.groundTop;
    ctx.fillRect(0, VIEW.GROUND_Y, VIEW.W, 10);
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, VIEW.GROUND_Y + 10, VIEW.W, VIEW.H - VIEW.GROUND_Y - 10);
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    for (let x = -((scrollPx * 1) % 46); x < VIEW.W; x += 46) {
      ctx.fillRect(x, VIEW.GROUND_Y + 26, 22, 4);
    }
    // Distance markers every 100 m.
    const m100 = Math.floor(distanceM / 100) * 100;
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.font = "bold 13px Trebuchet MS, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(m100 + " m", 16, VIEW.GROUND_Y + 62);
  }

  drawBarn(ctx, x, y) {
    ctx.fillStyle = "#8a2f1d";
    ctx.fillRect(x, y, 190, 150);
    ctx.fillStyle = "#6e2313";
    ctx.beginPath();
    ctx.moveTo(x - 12, y);
    ctx.lineTo(x + 95, y - 62);
    ctx.lineTo(x + 202, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#e8c15a";
    ctx.fillRect(x + 70, y + 70, 50, 80);
    ctx.strokeStyle = "#5b2d0e";
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 70, y + 70, 50, 80);
    ctx.beginPath();
    ctx.moveTo(x + 70, y + 70); ctx.lineTo(x + 120, y + 150);
    ctx.moveTo(x + 120, y + 70); ctx.lineTo(x + 70, y + 150);
    ctx.stroke();
  }

  drawBarnInterior(ctx) {
    ctx.fillStyle = "rgba(60,32,12,0.55)";
    for (let x = 0; x < VIEW.W; x += 120) ctx.fillRect(x, 0, 14, VIEW.GROUND_Y);
    // Hanging lamps: cord + small warm bulb, not big pale discs.
    for (let x = 90; x < VIEW.W; x += 260) {
      ctx.strokeStyle = "#3d2415";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 34); ctx.stroke();
      ctx.fillStyle = "rgba(247, 183, 51, 0.25)";
      ellipse(ctx, x, 48, 22, 22);
      ctx.fillStyle = "#f7b733";
      ellipse(ctx, x, 48, 9, 12);
    }
  }

  drawKitchen(ctx, scrollPx) {
    ctx.fillStyle = "rgba(255,255,255,0.10)";
    for (let y = 20; y < VIEW.GROUND_Y - 20; y += 56) {
      for (let x = -((scrollPx * 0.3) % 56); x < VIEW.W; x += 56) {
        ctx.fillRect(x, y, 48, 48);
      }
    }
    // Hanging pots.
    ctx.strokeStyle = "#3d2415";
    ctx.lineWidth = 4;
    for (let x = 120; x < VIEW.W; x += 260) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 46); ctx.stroke();
      ctx.fillStyle = "#4a4a4a";
      ellipse(ctx, x, 62, 26, 16);
    }
  }

  // ---- the turkey ----
  turkey(x, y, opts) {
    const ctx = this.ctx;
    const { ducking, panicked, flash, runPhase, hidden } = opts;
    const bob = ducking ? 0 : Math.abs(Math.sin(runPhase)) * 4;
    const bodyY = y - bob;
    if (flash) {
      ctx.save();
      ctx.globalAlpha = 0.55;
    }
    // Tail fan.
    const featherColors = ["#c96f2e", "#e2703a", "#f7b733", "#8a5a2b", "#d8a24a"];
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.translate(x - 16, bodyY - 8);
      ctx.rotate(i * 0.42 + (panicked ? Math.sin(runPhase * 3) * 0.06 : 0));
      ctx.fillStyle = featherColors[i + 2];
      ctx.beginPath();
      ctx.ellipse(-6, -26, 9, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = "#7a4a21";
    ellipse(ctx, x, bodyY, 26, ducking ? 18 : 22);
    ctx.fillStyle = "#9c6234";
    ellipse(ctx, x + 2, bodyY - 4, 20, 15);
    // Wing.
    ctx.fillStyle = "#5e3413";
    ctx.beginPath();
    ctx.ellipse(x - 4, bodyY - 2, 14, 9, -0.5, 0, Math.PI * 2);
    ctx.fill();
    // Head + neck.
    ctx.fillStyle = "#7a4a21";
    ctx.fillRect(x + 14, bodyY - 34, 10, 22);
    ctx.fillStyle = "#c96f2e";
    ellipse(ctx, x + 20, bodyY - 38, 11, 10);
    // Beak + wattle + eye.
    ctx.fillStyle = "#f7b733";
    ctx.beginPath();
    ctx.moveTo(x + 29, bodyY - 40); ctx.lineTo(x + 40, bodyY - 36); ctx.lineTo(x + 29, bodyY - 33);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#c94f2e";
    ellipse(ctx, x + 24, bodyY - 30, 4, 6);
    ctx.fillStyle = "#fff";
    ellipse(ctx, x + 23, bodyY - 41, 3.4, 3.4);
    ctx.fillStyle = "#1a1a1a";
    ellipse(ctx, x + 24, bodyY - 41, 1.8, 1.8);
    // Legs, running.
    ctx.strokeStyle = "#f7b733";
    ctx.lineWidth = 4;
    const legSwing = Math.sin(runPhase) * 10;
    ctx.beginPath();
    ctx.moveTo(x - 6, bodyY + 18); ctx.lineTo(x - 6 + legSwing, y + 4);
    ctx.moveTo(x + 8, bodyY + 18); ctx.lineTo(x + 8 - legSwing, y + 4);
    ctx.stroke();
    if (hidden) {
      ctx.fillStyle = "rgba(216,162,74,0.85)";
      ctx.font = "bold 15px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("HIDDEN!", x, bodyY - 62);
    }
    if (flash) ctx.restore();
  }

  // ---- the farmer ----
  farmer(x, y, opts) {
    const ctx = this.ctx;
    const { anim, mood, searching } = opts;
    const bob = Math.abs(Math.sin(anim)) * 3;
    const legSwing = Math.sin(anim) * 12;
    // Legs (overalls).
    ctx.strokeStyle = "#2e4a7a";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 52); ctx.lineTo(x - 4 + legSwing, y);
    ctx.moveTo(x + 10, y - 52); ctx.lineTo(x + 10 - legSwing, y);
    ctx.stroke();
    // Body: plaid shirt + overalls.
    ctx.fillStyle = "#b33a2b";
    rr(ctx, x - 16, y - 104 + bob, 44, 56, 8);
    ctx.fill();
    ctx.fillStyle = "#2e4a7a";
    rr(ctx, x - 12, y - 78 + bob, 36, 34, 6);
    ctx.fill();
    ctx.fillStyle = "#f7b733";
    ctx.fillRect(x - 12, y - 78 + bob, 36, 5);
    // Arms reaching forward.
    ctx.strokeStyle = "#b33a2b";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x + 22, y - 92 + bob); ctx.lineTo(x + 42, y - 74 + bob);
    ctx.moveTo(x + 22, y - 84 + bob); ctx.lineTo(x + 40, y - 62 + bob);
    ctx.stroke();
    // Head + straw hat.
    ctx.fillStyle = "#e8b98a";
    ellipse(ctx, x + 6, y - 116 + bob, 14, 14);
    ctx.fillStyle = "#f7b733";
    ellipse(ctx, x + 6, y - 126 + bob, 24, 7);
    ctx.fillStyle = "#e2703a";
    ctx.fillRect(x - 6, y - 140 + bob, 24, 12);
    // Angry eyes + moustache.
    ctx.fillStyle = "#1a1a1a";
    ctx.fillRect(x + 12, y - 120 + bob, 4, 3);
    ctx.fillRect(x + 20, y - 120 + bob, 4, 3);
    ctx.fillStyle = "#5b2d0e";
    ctx.fillRect(x + 8, y - 108 + bob, 18, 4);
    if (searching) {
      ctx.fillStyle = "#fff";
      ctx.font = "bold 16px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("?", x + 6, y - 158 + bob);
    }
    if (mood === "CORNER") {
      ctx.fillStyle = "#c0392b";
      ctx.font = "bold 15px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("GOTCHA!", x + 6, y - 158 + bob);
    }
  }

  // ---- hazards & corn ----
  obstacle(o) {
    const ctx = this.ctx;
    if (o.kind === "fence") {
      ctx.fillStyle = "#6e4423";
      ctx.fillRect(o.x, o.y + 8, o.w, 8);
      ctx.fillRect(o.x, o.y + 30, o.w, 8);
      ctx.fillStyle = "#8a5a30";
      ctx.fillRect(o.x + 2, o.y, 7, o.h);
      ctx.fillRect(o.x + o.w - 9, o.y, 7, o.h);
    } else if (o.kind === "hay") {
      ctx.fillStyle = "#d8a24a";
      ctx.beginPath();
      ctx.moveTo(o.x, o.y + o.h);
      ctx.quadraticCurveTo(o.x + o.w / 2, o.y - 14, o.x + o.w, o.y + o.h);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#b98a2e";
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(o.x + 8 + i * 14, o.y + o.h - 6);
        ctx.quadraticCurveTo(o.x + 12 + i * 14, o.y + 18, o.x + 16 + i * 14, o.y + o.h - 6);
        ctx.stroke();
      }
    } else if (o.kind === "oven") {
      ctx.fillStyle = "#3d3d3d";
      rr(ctx, o.x, o.y, o.w, o.h, 6);
      ctx.fill();
      ctx.fillStyle = "#1a1a1a";
      rr(ctx, o.x + 10, o.y + 12, o.w - 20, 30, 4);
      ctx.fill();
      // Fire inside the oven window.
      ctx.fillStyle = "#ff7b1c";
      ctx.beginPath();
      ctx.moveTo(o.x + 18, o.y + 38);
      ctx.quadraticCurveTo(o.x + 26, o.y + 14, o.x + 34, o.y + 34);
      ctx.quadraticCurveTo(o.x + 42, o.y + 16, o.x + 50, o.y + 34);
      ctx.quadraticCurveTo(o.x + 58, o.y + 18, o.x + 66, o.y + 38);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#f7b733";
      ellipse(ctx, o.x + o.w / 2, o.y + 32, 8, 6);
      ctx.fillStyle = "#c0392b";
      for (let i = 0; i < 3; i++) ellipse(ctx, o.x + 16 + i * 22, o.y + 52, 5, 5);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 13px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("HOT!", o.x + o.w / 2, o.y - 8);
    }
  }

  knife(k) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(k.x, k.y);
    if (k.swing) ctx.rotate(Math.sin(k.x / 60) * 0.35);
    ctx.fillStyle = "#5b2d0e";
    ctx.fillRect(-4, -34, 9, 22);
    ctx.fillStyle = "#d7dee8";
    ctx.beginPath();
    ctx.moveTo(-8, -12); ctx.lineTo(8, -12); ctx.lineTo(3, 34); ctx.lineTo(-3, 34);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillRect(-5, -10, 3, 36);
    ctx.restore();
  }

  corn(c) {
    const ctx = this.ctx;
    const y = c.y + Math.sin(c.bob) * 3;
    ctx.fillStyle = "#f7b733";
    ellipse(ctx, c.x, y, 10, 14);
    ctx.fillStyle = "#e2703a";
    for (let i = -1; i <= 1; i++) {
      ctx.fillRect(c.x + i * 5 - 1, y - 10, 2, 20);
    }
    ctx.fillStyle = "#7a9b3f";
    ctx.beginPath();
    ctx.moveTo(c.x - 8, y - 10); ctx.lineTo(c.x - 16, y - 20); ctx.lineTo(c.x - 2, y - 14);
    ctx.closePath(); ctx.fill();
  }

  leaves(leaves) {
    const ctx = this.ctx;
    for (const l of leaves) {
      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.rotate(l.rot);
      ctx.fillStyle = l.hue;
      ctx.fillRect(-l.size / 2, -l.size / 4, l.size, l.size / 2);
      ctx.restore();
    }
  }

  // Red vignette flash when the turkey is hurt.
  hurtFlash(alpha) {
    const ctx = this.ctx;
    ctx.fillStyle = `rgba(192, 57, 43, ${alpha})`;
    ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  }
}
