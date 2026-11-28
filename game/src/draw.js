// draw.js — all canvas drawing for GOBBLE RUN v2 (world + characters).
// Autumn palette, everything drawn in vector on the canvas: no images.
// The turkey, the farmer, fences, stoves, knives, bear traps, haystacks
// and corn are all hand-drawn shapes here.
(function () {
  "use strict";
  var T = window.GOBBLE_TUNE;

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ---- background ------------------------------------------------
  function background(ctx, state) {
    var st = T.STAGES[state.stage];
    var g = ctx.createLinearGradient(0, 0, 0, T.H);
    g.addColorStop(0, st.skyTop);
    g.addColorStop(1, st.skyBot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, T.W, T.H);
    // Sun / moon.
    ctx.fillStyle = "rgba(255,236,170,0.9)";
    ctx.beginPath(); ctx.arc(820, 84, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,236,170,0.35)";
    ctx.beginPath(); ctx.arc(820, 84, 58, 0, Math.PI * 2); ctx.fill();
    // Far hills.
    ctx.fillStyle = state.stage === 3 ? "#1d3d22" : "#a8642f";
    ctx.beginPath();
    ctx.moveTo(0, 400);
    var off = state.distance * 3 % 960;
    for (var x = -960; x <= 960; x += 160) {
      ctx.quadraticCurveTo(x + 80 - off, 330, x + 160 - off, 400);
    }
    ctx.lineTo(960, 540); ctx.lineTo(0, 540); ctx.closePath(); ctx.fill();
    // Parallax silhouettes: barn / trees depending on the stage.
    ctx.fillStyle = state.stage === 3 ? "#16301b" : "rgba(90,45,20,0.55)";
    var step = state.stage === 3 ? 90 : 190;
    var o2 = (state.distance * 9) % step;
    for (var i = -1; i < 12; i++) {
      var bx = i * step - o2 + 30;
      if (state.stage === 3) {
        // pine trees
        ctx.beginPath();
        ctx.moveTo(bx, 400); ctx.lineTo(bx + 22, 330); ctx.lineTo(bx + 44, 400);
        ctx.closePath(); ctx.fill();
        ctx.fillRect(bx + 18, 400, 8, 26);
      } else {
        // farmhouse / barn roof
        ctx.fillRect(bx, 372, 54, 54);
        ctx.beginPath();
        ctx.moveTo(bx - 6, 374); ctx.lineTo(bx + 27, 344); ctx.lineTo(bx + 60, 374);
        ctx.closePath(); ctx.fill();
      }
    }
    // Ground.
    ctx.fillStyle = st.ground;
    ctx.fillRect(0, T.GROUND_Y, T.W, T.H - T.GROUND_Y);
    ctx.fillStyle = st.grass;
    ctx.fillRect(0, T.GROUND_Y, T.W, 10);
    // Ground texture: little tufts scrolling with the world.
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    var o3 = (state.distance * T.PX_PER_M) % 64;
    for (var tx = -64; tx < T.W + 64; tx += 64) {
      var gx = tx - o3;
      ctx.fillRect(gx, T.GROUND_Y + 26, 26, 4);
      ctx.fillRect(gx + 34, T.GROUND_Y + 58, 18, 4);
    }
  }

  // ---- the turkey ------------------------------------------------
  function turkey(ctx, state) {
    if (state.hiding) return; // inside the haystack, invisible
    var x = state.tx, y = state.ty;
    var bob = state.onGround ? Math.sin(state.runCycle) * 3 : 0;
    var panic = state.panicT > 0 ? Math.sin(state.time * 40) * 4 : 0;
    var blink = state.invulnT > 0 && Math.floor(state.time * 12) % 2 === 0;
    ctx.save();
    ctx.translate(x + panic, y - bob);
    if (blink) ctx.globalAlpha = 0.45;
    // Tail feathers (fan).
    ctx.fillStyle = "#7a4a1f";
    for (var f = -2; f <= 2; f++) {
      ctx.save();
      ctx.translate(0, -34);
      ctx.rotate(f * 0.42);
      ctx.beginPath(); ctx.ellipse(0, -22, 7, 24, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = "#c98a3d";
    for (var f2 = -2; f2 <= 2; f2++) {
      ctx.save();
      ctx.translate(0, -34);
      ctx.rotate(f2 * 0.42);
      ctx.beginPath(); ctx.ellipse(0, -22, 3.5, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    // Legs.
    ctx.strokeStyle = "#e8a33d";
    ctx.lineWidth = 4;
    var legSwing = state.onGround ? Math.sin(state.runCycle) * 9 : 6;
    ctx.beginPath(); ctx.moveTo(-6, -12); ctx.lineTo(-6 + legSwing, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -12); ctx.lineTo(6 - legSwing, 0); ctx.stroke();
    // Body.
    ctx.fillStyle = "#8b5a2b";
    ctx.beginPath(); ctx.ellipse(0, -30, 26, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#a9743a";
    ctx.beginPath(); ctx.ellipse(4, -26, 18, 15, 0, 0, Math.PI * 2); ctx.fill();
    // Wing.
    ctx.fillStyle = "#6e4520";
    ctx.beginPath(); ctx.ellipse(-4, -28, 15, 9, -0.4, 0, Math.PI * 2); ctx.fill();
    // Head + beak + wattle.
    ctx.fillStyle = "#8b5a2b";
    ctx.beginPath(); ctx.arc(22, -52, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f2a007";
    ctx.beginPath(); ctx.moveTo(32, -54); ctx.lineTo(46, -50); ctx.lineTo(32, -46); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#d93a2b";
    ctx.beginPath(); ctx.ellipse(30, -42, 4, 7, 0.3, 0, Math.PI * 2); ctx.fill();
    // Eye: wide with panic when the farmer is close.
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(25, -56, state.farmerMode === "spotted" ? 5 : 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#111";
    ctx.beginPath(); ctx.arc(26, -56, 2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // ---- the farmer ------------------------------------------------
  function farmer(ctx, state) {
    var x = window.GOBBLE_FARMER.screenX(state);
    if (x < -90 || x > T.W + 40) return;
    var y = T.GROUND_Y;
    var run = state.time * 11;
    var legSwing = Math.sin(run) * 8;
    ctx.save();
    ctx.translate(x, y);
    // Legs (overalls).
    ctx.strokeStyle = "#2e4a7a";
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-4, -34); ctx.lineTo(-4 + legSwing, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(4, -34); ctx.lineTo(4 - legSwing, 0); ctx.stroke();
    // Body: red plaid shirt.
    ctx.fillStyle = "#b03a2e";
    rr(ctx, -16, -62, 32, 32, 6); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(-16, -52, 32, 3); ctx.fillRect(-16, -42, 32, 3);
    // Arms reaching forward, holding a pitchfork.
    ctx.strokeStyle = "#b03a2e";
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(8, -56); ctx.lineTo(30, -44); ctx.stroke();
    ctx.strokeStyle = "#7a4a1f";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(28, -70); ctx.lineTo(34, -20); ctx.stroke();
    ctx.strokeStyle = "#c9c9c9";
    ctx.lineWidth = 2;
    for (var p = -1; p <= 1; p++) {
      ctx.beginPath(); ctx.moveTo(28 + p * 4, -70); ctx.lineTo(30 + p * 4, -80); ctx.stroke();
    }
    // Head + straw hat.
    ctx.fillStyle = "#e8b98a";
    ctx.beginPath(); ctx.arc(0, -72, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#d9a441";
    ctx.beginPath(); ctx.ellipse(0, -80, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-10, -94, 20, 15);
    // Angry eyes.
    ctx.fillStyle = "#111";
    ctx.fillRect(2, -76, 3, 3); ctx.fillRect(9, -76, 3, 3);
    // "?" while searching, "!" while spotted.
    ctx.font = "bold 26px sans-serif";
    ctx.textAlign = "center";
    if (state.farmerMode === "searching") {
      ctx.fillStyle = "#ffd23f";
      ctx.fillText("?", 0, -112);
    } else if (state.farmerMode === "spotted") {
      ctx.fillStyle = "#ff3b30";
      ctx.fillText("!", 0, -112);
    }
    ctx.restore();
  }

  // ---- obstacles & pickups ---------------------------------------
  function fence(ctx, x) {
    ctx.strokeStyle = "#6e4520";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, T.GROUND_Y); ctx.lineTo(x, T.GROUND_Y - 52);
    ctx.moveTo(x + 34, T.GROUND_Y); ctx.lineTo(x + 34, T.GROUND_Y - 52);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 6, T.GROUND_Y - 46); ctx.lineTo(x + 40, T.GROUND_Y - 46);
    ctx.moveTo(x - 6, T.GROUND_Y - 26); ctx.lineTo(x + 40, T.GROUND_Y - 26);
    ctx.stroke();
  }

  function oven(ctx, x, t) {
    // Hot stove / oven: black box, glowing door, flames.
    ctx.fillStyle = "#2b2b2e";
    rr(ctx, x, T.GROUND_Y - 64, 62, 64, 6); ctx.fill();
    ctx.fillStyle = "#ff7a1a";
    rr(ctx, x + 10, T.GROUND_Y - 48, 42, 30, 4); ctx.fill();
    ctx.fillStyle = "#ffd23f";
    var fl = 4 + Math.sin(t * 9) * 2;
    ctx.beginPath();
    ctx.moveTo(x + 18, T.GROUND_Y - 20);
    ctx.quadraticCurveTo(x + 26, T.GROUND_Y - 34 - fl, x + 34, T.GROUND_Y - 20);
    ctx.quadraticCurveTo(x + 42, T.GROUND_Y - 30 - fl, x + 50, T.GROUND_Y - 20);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("HOT!", x + 31, T.GROUND_Y - 68);
  }

  function trap(ctx, x, t) {
    // Bear trap: steel jaws, half open, teeth.
    ctx.fillStyle = "#5a5f66";
    ctx.beginPath(); ctx.ellipse(x + 14, T.GROUND_Y - 4, 18, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#c9ccd1";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x + 14, T.GROUND_Y - 6, 14, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = "#e8e9eb";
    for (var i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 2 + i * 6, T.GROUND_Y - 12);
      ctx.lineTo(x + 5 + i * 6, T.GROUND_Y - 20 - (i % 2) * 3);
      ctx.lineTo(x + 8 + i * 6, T.GROUND_Y - 12);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "#ffd23f";
    ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("TRAP!", x + 14, T.GROUND_Y - 34);
  }

  function haystack(ctx, x, hiding) {
    ctx.fillStyle = hiding ? "#c98f2e" : "#e0aa3e";
    ctx.beginPath();
    ctx.moveTo(x - 34, T.GROUND_Y);
    ctx.quadraticCurveTo(x - 30, T.GROUND_Y - 52, x, T.GROUND_Y - 58);
    ctx.quadraticCurveTo(x + 30, T.GROUND_Y - 52, x + 34, T.GROUND_Y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#b57f22";
    ctx.lineWidth = 2;
    for (var i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 12, T.GROUND_Y - 50);
      ctx.lineTo(x + i * 14, T.GROUND_Y - 14);
      ctx.stroke();
    }
    if (hiding) {
      // Rustling tuft: something is inside.
      ctx.fillStyle = "#8b5a2b";
      ctx.beginPath(); ctx.ellipse(x, T.GROUND_Y - 58, 12, 7, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = "#fff";
      ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("HIDE ↓", x, T.GROUND_Y - 66);
    }
  }

  function corn(ctx, x, y, t) {
    var bobY = y + Math.sin(t * 4 + x) * 3;
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath(); ctx.ellipse(x, bobY, 9, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f2a007";
    for (var r = 0; r < 3; r++) {
      ctx.fillRect(x - 6, bobY - 10 + r * 8, 12, 2);
    }
    ctx.fillStyle = "#7fae4c";
    ctx.beginPath(); ctx.moveTo(x, bobY + 14); ctx.lineTo(x - 7, bobY + 24); ctx.lineTo(x + 7, bobY + 24); ctx.closePath(); ctx.fill();
  }

  function knife(ctx, state, k) {
    var x = window.GOBBLE_LEVEL.screenX(state, k.at);
    if (k.state === "warn") {
      // Telegraph: shadow + flashing "!" + dotted drop line.
      var pulse = Math.floor(state.time * 8) % 2 === 0;
      ctx.fillStyle = pulse ? "rgba(255,59,48,0.55)" : "rgba(255,59,48,0.25)";
      ctx.beginPath(); ctx.ellipse(x, T.GROUND_Y, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ff3b30";
      ctx.font = "bold 30px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("!", x, T.GROUND_Y - 150);
      ctx.strokeStyle = "rgba(255,59,48,0.7)";
      ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.moveTo(x, 90); ctx.lineTo(x, T.GROUND_Y - 120); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(201,204,209,0.85)";
      ctx.beginPath(); ctx.moveTo(x - 5, 60); ctx.lineTo(x + 5, 60); ctx.lineTo(x, 96); ctx.closePath(); ctx.fill();
    } else if (k.state === "fall") {
      var fy = 60 + (1 - k.t / 0.22) * (T.GROUND_Y - 70);
      ctx.fillStyle = "#c9ccd1";
      ctx.beginPath(); ctx.moveTo(x - 5, fy); ctx.lineTo(x + 5, fy); ctx.lineTo(x, fy + 36); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#7a4a1f";
      ctx.fillRect(x - 3, fy - 14, 6, 16);
    } else if (k.state === "landed") {
      ctx.fillStyle = "#c9ccd1";
      ctx.beginPath(); ctx.moveTo(x - 5, T.GROUND_Y - 44); ctx.lineTo(x + 5, T.GROUND_Y - 44); ctx.lineTo(x, T.GROUND_Y - 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#7a4a1f";
      ctx.fillRect(x - 3, T.GROUND_Y - 58, 6, 16);
    }
  }

  function world(ctx, state) {
    var L = window.GOBBLE_LEVEL;
    var i, x;
    for (i = 0; i < state.stacks.length; i++) {
      x = L.screenX(state, state.stacks[i].at);
      if (x > -60 && x < T.W + 60) haystack(ctx, x, state.hiding && state.hideStack === state.stacks[i]);
    }
    for (i = 0; i < state.obstacles.length; i++) {
      var o = state.obstacles[i];
      x = L.screenX(state, o.at);
      if (x < -90 || x > T.W + 90) continue;
      if (o.kind === "fence") fence(ctx, x);
      else if (o.kind === "oven") oven(ctx, x, state.time);
      else if (o.kind === "trap") trap(ctx, x, state.time);
    }
    for (i = 0; i < state.corns.length; i++) {
      var c = state.corns[i];
      if (c.taken) continue;
      x = L.screenX(state, c.at);
      if (x < -30 || x > T.W + 30) continue;
      corn(ctx, x, c.high ? T.GROUND_Y - 118 : T.GROUND_Y - 34, state.time);
    }
    for (i = 0; i < state.knives.length; i++) {
      knife(ctx, state, state.knives[i]);
    }
  }

  window.GOBBLE_DRAW = {
    background: background, turkey: turkey, farmer: farmer, world: world,
  };
})();
