// controls.js — keyboard + mouse input for GOBBLE RUN v2.
// Keeps a plain keys object; the game loop reads it every frame.
// Autopilot (debug ?auto=1) writes into the same object, so a scripted
// run goes through the exact same input path as a human player.
(function () {
  "use strict";

  var keys = {
    left: false, right: false, jump: false, down: false, sprint: false,
    jumpPressed: false, // edge: set true once per keydown, consumed by loop
  };

  var downMap = {
    ArrowLeft: "left", KeyA: "left",
    ArrowRight: "right", KeyD: "right",
    ArrowUp: "jump", KeyW: "jump", Space: "jump",
    ArrowDown: "down", KeyS: "down",
    ShiftLeft: "sprint", ShiftRight: "sprint",
  };

  function onKeyDown(e) {
    var k = downMap[e.code];
    if (k) {
      if (k === "jump" && !keys.jump) keys.jumpPressed = true;
      keys[k] = true;
      e.preventDefault();
    }
    if (e.code === "KeyM") window.GOBBLE_SOUND.toggleMute();
    if (e.code === "KeyP") window.GOBBLE_GAME.togglePause();
    if (e.code === "KeyR") window.GOBBLE_GAME.restart();
    if (e.code === "Enter" || e.code === "Space") window.GOBBLE_GAME.startIfTitle();
  }

  function onKeyUp(e) {
    var k = downMap[e.code];
    if (k) keys[k] = false;
  }

  // Mouse / touch: click the canvas = jump (and start from the title).
  function onPointer(e) {
    var g = window.GOBBLE_GAME;
    if (!g) return;
    if (g.state.mode === "title") { g.startIfTitle(); return; }
    if (g.state.mode === "play" && !keys.jump) keys.jumpPressed = true;
    keys.jump = true;
    setTimeout(function () { keys.jump = false; }, 120);
  }

  function init() {
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    var cv = document.getElementById("game");
    if (cv) {
      cv.addEventListener("pointerdown", onPointer);
      cv.addEventListener("touchstart", function (e) { e.preventDefault(); onPointer(e); }, { passive: false });
    }
  }

  window.GOBBLE_KEYS = keys;
  window.GOBBLE_CONTROLS = { init: init };
})();
