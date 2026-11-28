// GOBBLE RUN — everything the player sees, drawn as vector art on canvas.
// Readability first: the turkey and the farmer are drawn BIG, the HUD has
// exactly four elements (score, distance, lives, stamina), and stage names
// arrive as a huge center banner instead of small text.
import { CONFIG } from './config.js';

const TURKEY_X = CONFIG.turkeyScreenX;
const PX = CONFIG.pxPerMeter;

function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.font = `${weight || 'bold'} ${size}px Arial, Helvetica, sans-serif`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeStyle = 'rgba(40,20,5,0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function heart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 40, size / 40);
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.bezierCurveTo(-22, -6, -12, -22, 0, -10);
  ctx.bezierCurveTo(12, -22, 22, -6, 0, 12);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff2e4d' : 'rgba(255,255,255,0.25)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(40,20,5,0.8)';
  ctx.stroke();
  ctx.restore();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  toScreen(d, distance) {
    return TURKEY_X + (d - distance) * PX;
  }

  render(game) {
    const ctx = this.ctx;
    const stage = game.stage;
    this.drawBackground(ctx, game, stage);
    this.drawGround(ctx, game, stage);
    this.drawWorld(ctx, game, stage);
    if (game.screen === 'title') { this.drawTitle(ctx, game); return; }
    this.drawTurkey(ctx, game);
    this.drawFarmer(ctx, game);
    this.drawParticles(ctx, game);
    this.drawFloaters(ctx, game);
    this.drawHud(ctx, game);
    this.drawBanners(ctx, game);
    if (game.screen === 'paused') this.drawPaused(ctx);
    if (game.screen === 'caught') this.drawCaught(ctx, game);
    if (game.screen === 'escaped') this.drawEscaped(ctx, game);
    if (game.flash > 0) {
      ctx.fillStyle = `rgba(255,30,30,${(game.flash * 0.35).toFixed(2)})`;
      ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    }
  }

  drawBackground(ctx, game, stage) {
    const grad = ctx.createLinearGradient(0, 0, 0, CONFIG.groundY);
    grad.addColorStop(0, stage.skyTop);
    grad.addColorStop(1, stage.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.groundY);
    // Sun
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(1120, 90, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,243,176,0.4)';
    ctx.beginPath();
    ctx.arc(1120, 90, 72, 0, Math.PI * 2);
    ctx.fill();
    // Clouds drift slowly with the run.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 317 + 140 - game.distance * 6) % 1400 + 1400) % 1400 - 60;
      const cy = 60 + i * 42;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 70, 22, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 44, cy + 6, 52, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Far hills.
    ctx.fillStyle = stage.hill;
    ctx.beginPath();
    ctx.moveTo(0, CONFIG.groundY);
    for (let x = 0; x <= CONFIG.canvasWidth; x += 80) {
      ctx.lineTo(x, CONFIG.groundY - 46 - hash(Math.floor((x + game.distance * 8) / 80)) * 42);
    }
    ctx.lineTo(CONFIG.canvasWidth, CONFIG.groundY);
    ctx.closePath();
    ctx.fill();
    // Stage props on the horizon.
    ctx.fillStyle = stage.prop;
    if (game.stageIndex === 0) {
      // A barn silhouette on the farm.
      ctx.fillRect(880, CONFIG.groundY - 150, 190, 150);
      ctx.beginPath();
      ctx.moveTo(860, CONFIG.groundY - 150);
      ctx.lineTo(975, CONFIG.groundY - 230);
      ctx.lineTo(1090, CONFIG.groundY - 150);
      ctx.closePath();
      ctx.fill();
    } else if (game.stageIndex === 1) {
      ctx.fillRect(120, CONFIG.groundY - 170, 220, 170);
      ctx.beginPath();
      ctx.moveTo(100, CONFIG.groundY - 170);
      ctx.lineTo(230, CONFIG.groundY - 250);
      ctx.lineTo(360, CONFIG.groundY - 170);
      ctx.closePath();
      ctx.fill();
    } else if (game.stageIndex === 2) {
      // Kitchen windows.
      for (let i = 0; i < 3; i++) {
        ctx.fillRect(150 + i * 300, CONFIG.groundY - 200, 130, 130);
        ctx.fillStyle = 'rgba(255,220,150,0.7)';
        ctx.fillRect(165 + i * 300, CONFIG.groundY - 185, 100, 100);
        ctx.fillStyle = stage.prop;
      }
    } else {
      // Pine trees.
      for (let i = 0; i < 6; i++) {
        const tx = 60 + i * 210 - ((game.distance * 10) % 210);
        ctx.beginPath();
        ctx.moveTo(tx, CONFIG.groundY - 210);
        ctx.lineTo(tx + 55, CONFIG.groundY - 90);
        ctx.lineTo(tx - 55, CONFIG.groundY - 90);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(tx - 8, CONFIG.groundY - 92, 16, 92);
      }
    }
  }

  drawGround(ctx, game, stage) {
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, CONFIG.groundY, CONFIG.canvasWidth, CONFIG.canvasHeight - CONFIG.groundY);
    ctx.fillStyle = stage.groundDark;
    ctx.fillRect(0, CONFIG.groundY, CONFIG.canvasWidth, 10);
    // Grass tufts / dirt specks, anchored to world meters.
    const startM = Math.floor((game.distance - TURKEY_X / PX) / 2) * 2;
    for (let m = startM; m < game.distance + 30; m += 2) {
      const x = this.toScreen(m, game.distance);
      if (x < -20 || x > CONFIG.canvasWidth + 20) continue;
      const h = hash(m * 3.7);
      ctx.strokeStyle = stage.groundDark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, CONFIG.groundY + 26 + h * 90);
      ctx.lineTo(x - 5, CONFIG.groundY + 14 + h * 90);
      ctx.moveTo(x + 6, CONFIG.groundY + 26 + h * 90);
      ctx.lineTo(x + 11, CONFIG.groundY + 15 + h * 90);
      ctx.stroke();
    }
  }

  drawWorld(ctx, game, stage) {
    const d = game.distance;
    // Corn first (behind the turkey).
    for (const c of game.world.corns) {
      if (c.taken) continue;
      const x = this.toScreen(c.d, d);
      if (x < -40 || x > CONFIG.canvasWidth + 40) continue;
      const y = CONFIG.groundY - (c.air ? 150 : 26) + Math.sin(game.runTime * 4 + c.d) * 4;
      this.drawCorn(ctx, x, y);
    }
    // Haystacks.
    for (const h of game.world.haystacks) {
      const x = this.toScreen(h.d, d);
      if (x < -160 || x > CONFIG.canvasWidth + 160) continue;
      this.drawHaystack(ctx, x, CONFIG.groundY);
      if (!game.hidden && Math.abs(game.distance - h.d) < 6 && game.screen === 'playing') {
        text(ctx, '▼ DOWN TO HIDE', x, CONFIG.groundY - 130, 22, '#fff', 'center');
      }
    }
    // Hazards.
    for (const hz of game.world.hazards) {
      if (hz.state === 'done') continue;
      const x = this.toScreen(hz.d, d);
      if (x < -220 || x > CONFIG.canvasWidth + 220) continue;
      if (hz.kind === 'fence') this.drawFence(ctx, x, CONFIG.groundY);
      else if (hz.kind === 'oven') this.drawOven(ctx, x, CONFIG.groundY, game.runTime);
      else if (hz.kind === 'trap') this.drawTrap(ctx, x, CONFIG.groundY, hz);
      else if (hz.kind === 'knife') this.drawKnife(ctx, x, hz, game.runTime);
    }
  }

  drawCorn(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#2f9e44';
    ctx.beginPath();
    ctx.ellipse(-14, 6, 8, 18, -0.5, 0, Math.PI * 2);
    ctx.ellipse(14, 6, 8, 18, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a13a';
    for (let i = -1; i <= 1; i++) {
      ctx.fillRect(i * 7 - 2, -14, 4, 28);
    }
    ctx.restore();
  }

  drawHaystack(ctx, x, groundY) {
    ctx.save();
    ctx.translate(x, groundY);
    ctx.fillStyle = '#e9b949';
    ctx.beginPath();
    ctx.moveTo(-78, 0);
    ctx.quadraticCurveTo(-70, -95, 0, -100);
    ctx.quadraticCurveTo(70, -95, 78, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b98a2e';
    ctx.lineWidth = 3;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 18, -18);
      ctx.lineTo(i * 22, -78);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawFence(ctx, x, groundY) {
    ctx.save();
    ctx.translate(x, groundY);
    ctx.fillStyle = '#8a5a28';
    ctx.fillRect(-34, -72, 10, 72);
    ctx.fillRect(24, -72, 10, 72);
    ctx.fillStyle = '#a9743a';
    ctx.fillRect(-44, -66, 88, 12);
    ctx.fillRect(-44, -40, 88, 12);
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.moveTo(-34, -72);
    ctx.lineTo(-29, -84);
    ctx.lineTo(-24, -72);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(24, -72);
    ctx.lineTo(29, -84);
    ctx.lineTo(34, -72);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawOven(ctx, x, groundY, t) {
    const glow = 0.55 + Math.sin(t * 6) * 0.2;
    ctx.save();
    ctx.translate(x, groundY);
    // Heat glow on the ground.
    ctx.fillStyle = `rgba(255,110,20,${glow * 0.35})`;
    ctx.beginPath();
    ctx.ellipse(0, 4, 110, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body.
    ctx.fillStyle = '#5b4a68';
    ctx.fillRect(-72, -118, 144, 118);
    ctx.fillStyle = '#3d3247';
    ctx.fillRect(-72, -118, 144, 14);
    // Glowing door.
    const dg = ctx.createLinearGradient(0, -96, 0, -18);
    dg.addColorStop(0, '#ffe066');
    dg.addColorStop(0.5, '#ff7b00');
    dg.addColorStop(1, '#d62828');
    ctx.fillStyle = dg;
    ctx.fillRect(-52, -96, 104, 78);
    ctx.strokeStyle = '#2b2133';
    ctx.lineWidth = 5;
    ctx.strokeRect(-52, -96, 104, 78);
    // Flames licking out of the door.
    ctx.fillStyle = '#ffd23e';
    for (let i = 0; i < 3; i++) {
      const fx = -30 + i * 30 + Math.sin(t * 9 + i * 2) * 5;
      ctx.beginPath();
      ctx.moveTo(fx - 10, -20);
      ctx.quadraticCurveTo(fx, -58 - Math.sin(t * 7 + i) * 10, fx + 10, -20);
      ctx.closePath();
      ctx.fill();
    }
    // Smoke.
    ctx.fillStyle = 'rgba(120,120,120,0.55)';
    for (let i = 0; i < 3; i++) {
      const sy = -130 - ((t * 30 + i * 40) % 90);
      ctx.beginPath();
      ctx.arc(-20 + i * 20 + Math.sin(t * 2 + i) * 6, sy, 12 + i * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Chimney.
    ctx.fillStyle = '#3d3247';
    ctx.fillRect(38, -148, 26, 32);
    ctx.restore();
  }

  drawTrap(ctx, x, groundY, hz) {
    ctx.save();
    ctx.translate(x, groundY);
    // Red warning flag so the trap can never be missed.
    ctx.strokeStyle = '#7c3620';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(52, 0);
    ctx.lineTo(52, -92);
    ctx.stroke();
    ctx.fillStyle = '#ff2e4d';
    ctx.beginPath();
    ctx.moveTo(52, -92);
    ctx.lineTo(92, -80);
    ctx.lineTo(52, -66);
    ctx.closePath();
    ctx.fill();
    // Steel jaws, wide open.
    ctx.fillStyle = '#8d99ae';
    ctx.beginPath();
    ctx.ellipse(-26, -6, 34, 12, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(26, -6, 34, 12, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e5e5e5';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 14 - 4, -16);
      ctx.lineTo(i * 14, -30);
      ctx.lineTo(i * 14 + 4, -16);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#5c677d';
    ctx.beginPath();
    ctx.arc(0, -4, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawKnife(ctx, x, hz, t) {
    const groundY = CONFIG.groundY;
    if (hz.state === 'idle') return;
    if (hz.state === 'falling') {
      const progress = 1 - hz.t / CONFIG.knifeTelegraphSeconds;
      // Telegraph: red dashed line + pulsing danger shadow on the ground.
      ctx.save();
      ctx.strokeStyle = 'rgba(255,46,77,0.9)';
      ctx.lineWidth = 5;
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      ctx.moveTo(x, 90);
      ctx.lineTo(x, groundY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = `rgba(255,46,77,${0.35 + 0.3 * Math.sin(t * 14)})`;
      ctx.beginPath();
      ctx.ellipse(x, groundY + 4, 46, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // The blade falls from the sky.
      const bladeY = 60 + progress * progress * (groundY - 120);
      ctx.translate(x, bladeY);
      ctx.rotate(0.25);
      this.knifeShape(ctx);
      ctx.restore();
    } else if (hz.state === 'landed') {
      ctx.save();
      ctx.translate(x, groundY - 52);
      ctx.rotate(0.35);
      this.knifeShape(ctx);
      ctx.restore();
    }
  }

  knifeShape(ctx) {
    // A big carving knife: silver blade, dark handle, motion lines.
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 4;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(-26, -46 + i * 16);
      ctx.lineTo(-40, -46 + i * 16);
      ctx.stroke();
    }
    ctx.fillStyle = '#e8e8e8';
    ctx.beginPath();
    ctx.moveTo(-12, -70);
    ctx.lineTo(12, -70);
    ctx.lineTo(12, 30);
    ctx.lineTo(0, 52);
    ctx.lineTo(-12, 30);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9aa0a6';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#5b3a1e';
    ctx.fillRect(-12, -96, 24, 28);
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(-12, -70, 24, 5);
  }

  drawTurkey(ctx, game) {
    if (game.hidden) return; // tucked inside the haystack
    const x = TURKEY_X;
    const y = CONFIG.groundY - game.turkeyY;
    const runPhase = game.distance * 2.4;
    const airborne = game.turkeyY > 4;
    const blink = game.invuln > 0 && Math.floor(game.runTime * 14) % 2 === 0;
    ctx.save();
    ctx.translate(x, y);
    if (blink) ctx.globalAlpha = 0.35;
    const panic = game.farmer.close;
    // Legs.
    ctx.strokeStyle = '#e8a13a';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    const legSwing = airborne ? 0.5 : Math.sin(runPhase) * 0.55;
    ctx.beginPath();
    ctx.moveTo(-8, -38);
    ctx.lineTo(-8 + Math.sin(legSwing) * 22, 0);
    ctx.moveTo(10, -38);
    ctx.lineTo(10 + Math.sin(legSwing + Math.PI) * 22, 0);
    ctx.stroke();
    // Tail fan.
    ctx.fillStyle = '#8a5a28';
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate(i * 0.32);
      ctx.beginPath();
      ctx.ellipse(-52, -78, 16, 42, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#c96f2e';
    for (let i = -1; i <= 1; i++) {
      ctx.save();
      ctx.rotate(i * 0.32);
      ctx.beginPath();
      ctx.ellipse(-52, -78, 10, 34, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.ellipse(0, -58, 56, 44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a28';
    ctx.beginPath();
    ctx.ellipse(6, -52, 44, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing, flapping when airborne.
    ctx.fillStyle = '#5b3a1e';
    ctx.save();
    ctx.translate(-6, -62);
    ctx.rotate(airborne ? -0.9 + Math.sin(game.runTime * 16) * 0.4 : Math.sin(runPhase) * 0.15);
    ctx.beginPath();
    ctx.ellipse(-14, 0, 26, 14, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Head.
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.arc(44, -108, 24, 0, Math.PI * 2);
    ctx.fill();
    // Beak.
    ctx.fillStyle = '#ffb703';
    ctx.beginPath();
    ctx.moveTo(62, -112);
    ctx.lineTo(84, -104);
    ctx.lineTo(62, -98);
    ctx.closePath();
    ctx.fill();
    // Wattle.
    ctx.fillStyle = '#ff2e4d';
    ctx.beginPath();
    ctx.ellipse(58, -92, 7, 12, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // Eye: wide with panic when the farmer is close.
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(50, -114, panic ? 9 : 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1d1d';
    ctx.beginPath();
    ctx.arc(52, -114, panic ? 4.5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawFarmer(ctx, game) {
    const farmer = game.farmer;
    // Visual compression: the farmer is drawn nearer than his true gap so
    // he is always on screen, big and readable, right behind the turkey.
    const gap = farmer.gap;
    const fx = Math.max(24, TURKEY_X - 92 - gap * 20);
    const scale = 0.92 + Math.max(0, 12 - gap) * 0.02;
    const y = CONFIG.groundY;
    const runPhase = game.runTime * 11;
    ctx.save();
    ctx.translate(fx, y);
    ctx.scale(scale, scale);
    if (farmer.searching) {
      text(ctx, '?', 10, -215, 64, '#ffd23e', 'center');
      text(ctx, 'SEARCHING...', 10, -248, 26, '#fff', 'center');
    } else if (gap < 2.5) {
      text(ctx, '!', 10, -215, 72, '#ff2e4d', 'center');
    }
    // Legs.
    ctx.strokeStyle = '#2b3a67';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -78);
    ctx.lineTo(-6 + Math.sin(runPhase) * 26, 0);
    ctx.moveTo(12, -78);
    ctx.lineTo(12 + Math.sin(runPhase + Math.PI) * 26, 0);
    ctx.stroke();
    // Boots.
    ctx.fillStyle = '#5b3a1e';
    ctx.fillRect(-16 + Math.sin(runPhase) * 26, -12, 24, 12);
    ctx.fillRect(2 + Math.sin(runPhase + Math.PI) * 26, -12, 24, 12);
    // Body: red shirt, blue overalls.
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(-24, -148, 56, 76);
    ctx.fillStyle = '#2b3a67';
    ctx.fillRect(-24, -108, 56, 36);
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(-24, -112, 56, 6);
    // Arms reaching forward, one holding a pitchfork.
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(20, -138);
    ctx.lineTo(52, -108);
    ctx.moveTo(18, -128);
    ctx.lineTo(48, -96);
    ctx.stroke();
    // Pitchfork.
    ctx.strokeStyle = '#8d99ae';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(48, -170);
    ctx.lineTo(48, -84);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(38, -170);
    ctx.lineTo(38, -196);
    ctx.moveTo(48, -170);
    ctx.lineTo(48, -200);
    ctx.moveTo(58, -170);
    ctx.lineTo(58, -196);
    ctx.stroke();
    // Head.
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath();
    ctx.arc(8, -168, 24, 0, Math.PI * 2);
    ctx.fill();
    // Angry brows when close.
    ctx.strokeStyle = '#3d2b1f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-2, -178);
    ctx.lineTo(10, -174);
    ctx.moveTo(26, -178);
    ctx.lineTo(14, -174);
    ctx.stroke();
    // Eyes + moustache.
    ctx.fillStyle = '#1d1d1d';
    ctx.beginPath();
    ctx.arc(2, -170, 3, 0, Math.PI * 2);
    ctx.arc(18, -170, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(-4, -156, 26, 6);
    // Straw hat.
    ctx.fillStyle = '#e9b949';
    ctx.beginPath();
    ctx.ellipse(8, -188, 40, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(8, -194, 24, 12, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(-16, -196, 48, 6);
    ctx.restore();
  }

  drawParticles(ctx, game) {
    for (const p of game.particles) {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.t / 0.7);
      ctx.fillRect(TURKEY_X + p.x - 4, CONFIG.groundY - game.turkeyY - 90 + p.y - 4, 8, 8);
    }
    ctx.globalAlpha = 1;
  }

  drawFloaters(ctx, game) {
    for (const f of game.floaters) {
      const x = this.toScreen(f.x, game.distance);
      text(ctx, f.text, x, CONFIG.groundY - f.y, 26, '#ffd23e', 'center');
    }
  }

  // The HUD is exactly four big elements: score, distance, lives, stamina.
  drawHud(ctx, game) {
    // Score, top-left.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 20px Arial, Helvetica, sans-serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(40,20,5,0.85)';
    ctx.strokeText('SCORE', 28, 30);
    ctx.fillStyle = '#fff';
    ctx.fillText('SCORE', 28, 30);
    text(ctx, String(game.score), 28, 66, 52, '#ffd23e', 'left');
    // Distance, top-center, one centered string so it never collides.
    text(ctx, `${Math.floor(game.distance)} m / 1000 m`, CONFIG.canvasWidth / 2, 44, 46, '#fff', 'center');
    // Lives: three big hearts, top-right.
    for (let i = 0; i < CONFIG.lives; i++) {
      heart(ctx, CONFIG.canvasWidth - 46 - i * 56, 52, 46, i < game.lives);
    }
    // Stamina: one thick bar, bottom-left.
    const bx = 28, by = CONFIG.canvasHeight - 52, bw = 280, bh = 26;
    text(ctx, 'STAMINA', bx, by - 18, 20, '#fff', 'left');
    ctx.fillStyle = 'rgba(40,20,5,0.6)';
    ctx.fillRect(bx - 4, by - 4, bw + 8, bh + 8);
    ctx.fillStyle = '#3d3247';
    ctx.fillRect(bx, by, bw, bh);
    const frac = game.stamina / CONFIG.staminaMax;
    ctx.fillStyle = frac > 0.5 ? '#7ed957' : frac > 0.25 ? '#ffd23e' : '#ff2e4d';
    ctx.fillRect(bx, by, Math.max(0, bw * frac), bh);
    if (game.sprinting) text(ctx, 'SPRINT!', bx + bw + 14, by + 13, 24, '#ffd23e', 'left');
  }

  drawBanners(ctx, game) {
    if (game.bannerT > 0 && game.banner) {
      const alpha = Math.min(1, game.bannerT);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(40,20,5,0.55)';
      ctx.fillRect(0, 250, CONFIG.canvasWidth, 150);
      text(ctx, game.banner.text, CONFIG.canvasWidth / 2, 300, 72, '#ffd23e', 'center');
      text(ctx, game.banner.sub, CONFIG.canvasWidth / 2, 360, 40, '#fff', 'center');
      ctx.restore();
    }
    if (game.spottedT > 0) {
      text(ctx, 'SPOTTED!', CONFIG.canvasWidth / 2, 150, 64, '#ff2e4d', 'center');
    }
    if (game.hidden) {
      text(ctx, 'HIDDEN!', TURKEY_X, CONFIG.groundY - 170, 56, '#7ed957', 'center');
      if (game.hideTime > CONFIG.hideSafeSeconds) {
        text(ctx, 'HE IS COMING...', TURKEY_X, CONFIG.groundY - 210, 26, '#ff2e4d', 'center');
      }
    }
  }

  drawTitle(ctx, game) {
    ctx.fillStyle = 'rgba(40,20,5,0.22)';
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    text(ctx, 'GOBBLE RUN', CONFIG.canvasWidth / 2, 150, 118, '#ffd23e', 'center');
    text(ctx, '1000 m, 4 stages — outrun the farmer, dodge the oven', CONFIG.canvasWidth / 2, 228, 30, '#fff', 'center');
    // The stars of the show, big in the middle — lifted so the text lines
    // below them stay clear.
    ctx.save();
    ctx.translate(0, -118);
    const fake = { ...game, turkeyY: 0, runTime: 0, farmer: { ...game.farmer, gap: 9, searching: false, close: true } };
    this.drawTurkey(ctx, fake);
    this.drawFarmer(ctx, fake);
    ctx.restore();
    text(ctx, '4 STAGES  •  1000 m  •  3 LIVES  •  STAMINA + HIDING', CONFIG.canvasWidth / 2, 470, 26, '#fff', 'center');
    text(ctx, 'FENCES  •  HOT OVENS  •  FALLING KNIVES  •  BEAR TRAPS  •  CORN COMBO', CONFIG.canvasWidth / 2, 502, 24, '#ffd23e', 'center');
    text(ctx, 'SPACE jump   •   DOWN hide in hay   •   SHIFT sprint   •   P pause', CONFIG.canvasWidth / 2, 536, 24, '#ffe9a8', 'center');
    // Steady prompt: a screenshot must always show how to start.
    text(ctx, 'PRESS SPACE OR CLICK TO RUN', CONFIG.canvasWidth / 2, 580, 34, '#fff', 'center');
    if (game.bestScore > 0) {
      text(ctx, `BEST  ${game.bestScore} pts  •  ${game.bestDistance} m`, CONFIG.canvasWidth / 2, 636, 22, '#ffe9a8', 'center');
    }
  }

  drawPaused(ctx) {
    ctx.fillStyle = 'rgba(40,20,5,0.6)';
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    text(ctx, 'PAUSED', CONFIG.canvasWidth / 2, 330, 84, '#fff', 'center');
    text(ctx, 'Press P to keep running', CONFIG.canvasWidth / 2, 400, 28, '#ffe9a8', 'center');
  }

  drawCaught(ctx, game) {
    ctx.fillStyle = 'rgba(40,20,5,0.72)';
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    text(ctx, 'CAUGHT!', CONFIG.canvasWidth / 2, 180, 120, '#ff2e4d', 'center');
    // The subtitle names the exact distance where the run ended.
    const reason = (game.endReason || 'The farmer grabbed you!').replace(/!$/, '');
    text(ctx, `${reason} at ${Math.floor(game.distance)} m!`, CONFIG.canvasWidth / 2, 258, 30, '#fff', 'center');
    // The farmer and the dizzy turkey are already on screen from the run;
    // mark the turkey with stars.
    text(ctx, '★  ★  ★', TURKEY_X + 30, CONFIG.groundY - 130, 30, '#ffd23e', 'center');
    text(ctx, `SCORE ${game.score}   •   DISTANCE ${Math.floor(game.distance)} m   •   BEST ${game.bestScore}`, CONFIG.canvasWidth / 2, 560, 28, '#fff', 'center');
    text(ctx, 'Press R to run again', CONFIG.canvasWidth / 2, 620, 30, '#ffd23e', 'center');
  }

  drawEscaped(ctx, game) {
    ctx.fillStyle = 'rgba(20,50,20,0.6)';
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    text(ctx, 'ESCAPED!', CONFIG.canvasWidth / 2, 180, 120, '#7ed957', 'center');
    text(ctx, 'You ran 1000 m to freedom — Thanksgiving is cancelled!', CONFIG.canvasWidth / 2, 258, 30, '#fff', 'center');
    // The turkey is already on screen from the run, mid-stride into the woods.
    text(ctx, `SCORE ${game.score}   •   CORN ${game.cornCount}   •   BEST ${game.bestScore}`, CONFIG.canvasWidth / 2, 560, 28, '#fff', 'center');
    text(ctx, 'Press R to run again', CONFIG.canvasWidth / 2, 620, 30, '#ffd23e', 'center');
  }
}
