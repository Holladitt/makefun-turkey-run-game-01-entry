// sound.js — all sound for GOBBLE RUN v2, made with the WebAudio API.
// No audio files: every effect is a small oscillator blip, so the game
// works offline with zero network requests.
(function () {
  "use strict";
  var ctx = null;
  var muted = false;

  function ac() {
    if (!ctx) {
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    var c = ac();
    if (!c) return;
    var t0 = c.currentTime;
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function jump() { tone(300, 0.16, "square", 0.07, 620); }
  function corn() { tone(880, 0.09, "sine", 0.1); setTimeout(function () { tone(1320, 0.1, "sine", 0.08); }, 55); }
  function thud() { tone(120, 0.18, "triangle", 0.16, 60); }
  function hurt() { tone(220, 0.3, "sawtooth", 0.13, 90); }
  function warn() { tone(1200, 0.12, "square", 0.06, 1200); }
  function spotted() { tone(660, 0.1, "square", 0.09); setTimeout(function () { tone(660, 0.1, "square", 0.09); }, 130); }
  function hide() { tone(500, 0.2, "sine", 0.08, 240); }
  function stage() { tone(523, 0.12, "triangle", 0.1); setTimeout(function () { tone(784, 0.16, "triangle", 0.1); }, 120); }
  function caught() {
    tone(392, 0.25, "sawtooth", 0.1, 370);
    setTimeout(function () { tone(311, 0.25, "sawtooth", 0.1, 300); }, 240);
    setTimeout(function () { tone(233, 0.5, "sawtooth", 0.1, 180); }, 480);
  }
  function escaped() {
    var notes = [523, 659, 784, 1047];
    notes.forEach(function (n, i) {
      setTimeout(function () { tone(n, 0.22, "triangle", 0.11); }, i * 140);
    });
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  window.GOBBLE_SOUND = {
    jump: jump, corn: corn, thud: thud, hurt: hurt, warn: warn,
    spotted: spotted, hide: hide, stage: stage, caught: caught,
    escaped: escaped, toggleMute: toggleMute,
    get muted() { return muted; },
  };
})();
