// hud.js — HUD, stage banners, title and end screens for GOBBLE RUN v2.
// Everything is drawn big and high-contrast: the game is often viewed
// shrunk, so the HUD must read at a glance.
(function () {
  "use strict";
  var T = window.GOBBLE_TUNE;

  function bar(ctx, x, y, w, h, frac, fill, label) {
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = fill;
    ctx.fillRect(x + 2, y + 2, (w - 4) * Math.max(0, Math.min(1, frac)), h - 4);
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
    if (label) {
      ctx.fillStyle = "#fff";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(label, x + 5, y + h - 4);
    }
  }

  function hearts(ctx, x, y, lives) {
    for (var i = 0; i < T.LIVES; i++) {
      var hx = x + i * 26;
      ctx.fillStyle = i < lives ? "#ff3b30" : "rgba(255,255,255,0.25)";
      ctx.beginPath();
      ctx.moveTo(hx, y + 6);
      ctx.bezierCurveTo(hx - 8, y - 4, hx - 14, y + 6, hx, y + 14);
      ctx.bezierCurveTo(hx + 14, y + 6, hx + 8, y - 4, hx, y + 6);
      ctx.fill();
    }
  }

  function hud(ctx, state) {
    // Top panel.
    ctx.fillStyle = "rgba(20,12,6,0.62)";
    ctx.fillRect(0, 0, T.W, 86);
    ctx.textBaseline = "alphabetic";
    // Row 1: score / best / distance / lives.
    ctx.fillStyle = "#ffd23f";
    ctx.font = "bold 24px sans-serif"; ctx.textAlign = "left";
    ctx.fillText("SCORE " + String(Math.floor(state.score)).padStart(6, "0"), 14, 30);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText("BEST " + Math.floor(state.best), 250, 28);
    ctx.fillStyle = "#9be15d";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText(Math.floor(state.distance) + " m", 420, 30);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 13px sans-serif";
    ctx.fillText("/ 1000 m", 520, 28);
    hearts(ctx, 640, 12, state.lives);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 15px sans-serif";
    ctx.fillText("x" + state.comboMult + " COMBO", 760, 28);
    ctx.fillStyle = "#ffd23f";
    ctx.font = "bold 15px sans-serif";
    ctx.fillText("CORN " + state.combo, 850, 28);
    // Row 2: stamina bar, farmer gap, stage progress.
    bar(ctx, 14, 48, 240, 16, state.stamina / T.STAMINA_MAX,
      state.exhausted ? "#ff3b30" : "#37c978",
      state.exhausted ? "STAMINA — TIRED!" : "STAMINA (SHIFT = SPRINT)");
    ctx.fillStyle = state.farmerMode === "spotted" ? "#ff3b30" : "#fff";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText("FARMER " + Math.max(0, Math.floor(state.gap)) + " m", 280, 62);
    // Stage progress: 4 segments.
    var segW = 96, segX = 470;
    for (var s = 0; s < 4; s++) {
      var done = state.distance >= T.STAGES[s].from;
      var cur = s === state.stage;
      ctx.fillStyle = done ? "#ffd23f" : "rgba(255,255,255,0.25)";
      ctx.fillRect(segX + s * (segW + 6), 48, segW, 10);
      ctx.fillStyle = cur ? "#ffd23f" : "#fff";
      ctx.font = "bold 10px sans-serif"; ctx.textAlign = "center";
      ctx.fillText(T.STAGES[s].name, segX + s * (segW + 6) + segW / 2, 78);
    }
    ctx.textAlign = "left";
    // Alerts.
    if (state.farmerMode === "searching") {
      ctx.fillStyle = "#ffd23f";
      ctx.font = "bold 26px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("SEARCHING...", T.W / 2, 130);
      ctx.textAlign = "left";
    } else if (state.farmerMode === "spotted" && state.spottedT > 0) {
      ctx.fillStyle = "#ff3b30";
      ctx.font = "bold 30px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("SPOTTED!", T.W / 2, 130);
      ctx.textAlign = "left";
    }
    // Red flash on hit.
    if (state.flashT > 0) {
      ctx.fillStyle = "rgba(255,40,30," + (state.flashT * 0.5) + ")";
      ctx.fillRect(0, 0, T.W, T.H);
    }
    // Stage banner.
    if (state.bannerT > 0) {
      var a = Math.min(1, state.bannerT);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = "rgba(20,12,6,0.75)";
      ctx.fillRect(0, 190, T.W, 92);
      ctx.fillStyle = "#ffd23f";
      ctx.font = "bold 40px sans-serif"; ctx.textAlign = "center";
      ctx.fillText(state.banner, T.W / 2, 236);
      ctx.fillStyle = "#fff";
      ctx.font = "18px sans-serif";
      ctx.fillText(T.STAGES[state.stage].sub, T.W / 2, 266);
      ctx.restore();
      ctx.textAlign = "left";
    }
  }

  function title(ctx, state) {
    ctx.fillStyle = "rgba(30,16,6,0.45)";
    ctx.fillRect(0, 0, T.W, T.H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd23f";
    ctx.font = "bold 72px sans-serif";
    ctx.fillText("GOBBLE RUN", T.W / 2, 130);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 26px sans-serif";
    ctx.fillText("1000 m, 4 stages, 5 hazards — Escape the Thanksgiving Table", T.W / 2, 172);
    ctx.font = "20px sans-serif";
    ctx.fillStyle = "#ffe9a8";
    var lines = [
      "4 STAGES: Farmyard → Barn → Kitchen → Woods",
      "3 LIVES • STAMINA + SPRINT (Shift) • HIDE in haystacks (Down)",
      "Dodge fences, hot ovens, carving knives & bear traps — grab corn for combo!",
    ];
    for (var i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], T.W / 2, 214 + i * 30);
    }
    ctx.fillStyle = "#fff";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText("SPACE / CLICK to jump  •  ← → to step  •  SHIFT sprint  •  ↓ hide  •  P pause  •  M mute", T.W / 2, 330);
    if (state.best > 0) {
      ctx.fillStyle = "#ffd23f";
      ctx.font = "bold 20px sans-serif";
      ctx.fillText("BEST SCORE " + Math.floor(state.best) + "   •   BEST DISTANCE " + Math.floor(state.bestDist) + " m", T.W / 2, 366);
    }
    var blink = Math.floor(state.time * 2) % 2 === 0;
    if (blink) {
      ctx.fillStyle = "#fff";
      ctx.font = "bold 30px sans-serif";
      ctx.fillText("PRESS SPACE OR CLICK TO START", T.W / 2, 420);
    }
    ctx.textAlign = "left";
  }

  function end(ctx, state) {
    var escaped = state.mode === "escaped";
    ctx.fillStyle = escaped ? "rgba(20,60,25,0.55)" : "rgba(40,8,4,0.6)";
    ctx.fillRect(0, 0, T.W, T.H);
    ctx.textAlign = "center";
    ctx.fillStyle = escaped ? "#9be15d" : "#ff6b5e";
    ctx.font = "bold 64px sans-serif";
    ctx.fillText(escaped ? "ESCAPED!" : "CAUGHT!", T.W / 2, 150);
    ctx.fillStyle = "#fff";
    ctx.font = "24px sans-serif";
    ctx.fillText(escaped
      ? "You made it through the Woods — 1000 m to freedom!"
      : "The farmer got you at " + Math.floor(state.distance) + " m. The table is set...",
      T.W / 2, 196);
    ctx.font = "bold 28px sans-serif";
    ctx.fillStyle = "#ffd23f";
    ctx.fillText("SCORE " + Math.floor(state.score) + "    •    DISTANCE " + Math.floor(state.distance) + " m", T.W / 2, 252);
    ctx.fillStyle = "#fff";
    ctx.font = "20px sans-serif";
    ctx.fillText("BEST " + Math.floor(state.best) + "    •    BEST DISTANCE " + Math.floor(state.bestDist) + " m    •    CORN COMBO x" + state.comboMult, T.W / 2, 288);
    ctx.font = "bold 24px sans-serif";
    ctx.fillText(escaped ? "Press R — Run again" : "Press R — Try again", T.W / 2, 340);
    ctx.textAlign = "left";
  }

  function paused(ctx) {
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(0, 0, T.W, T.H);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 44px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("PAUSED", T.W / 2, 270);
    ctx.font = "20px sans-serif";
    ctx.fillText("Press P to continue", T.W / 2, 306);
    ctx.textAlign = "left";
  }

  window.GOBBLE_HUD = {
    hud: hud, title: title, end: end, paused: paused,
  };
})();
