// audio.js — all sound is synthesized with the WebAudio API.
// No audio files exist; every effect is an oscillator + gain envelope.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch (e) { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
  }

  toggleMute() { this.muted = !this.muted; return this.muted; }

  // One short tone. freq slides to freqEnd over `dur` seconds.
  tone(freq, freqEnd, dur, type, vol, delay = 0) {
    if (this.muted || !this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || "square";
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd && freqEnd !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + dur);
    }
    gain.gain.setValueAtTime(vol || 0.08, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  jump() { this.tone(320, 640, 0.14, "square", 0.06); }
  corn() { this.tone(880, 1320, 0.09, "sine", 0.09); this.tone(1320, 1760, 0.1, "sine", 0.06, 0.07); }
  stumble() { this.tone(180, 70, 0.22, "sawtooth", 0.1); }
  burn() { this.tone(220, 55, 0.4, "sawtooth", 0.12); this.tone(110, 40, 0.4, "square", 0.08, 0.05); }
  spotted() { this.tone(520, 780, 0.1, "square", 0.07); this.tone(520, 780, 0.1, "square", 0.07, 0.12); }
  hide() { this.tone(600, 240, 0.25, "sine", 0.07); }
  caught() {
    this.tone(392, 392, 0.18, "triangle", 0.1);
    this.tone(311, 311, 0.18, "triangle", 0.1, 0.18);
    this.tone(233, 150, 0.5, "triangle", 0.12, 0.36);
  }
  escaped() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.22, "triangle", 0.1, i * 0.13));
  }
  // The turkey's own gobble: fast low blips.
  gobble() {
    for (let i = 0; i < 5; i++) this.tone(240 - i * 18, 140, 0.07, "square", 0.06, i * 0.08);
  }
  click() { this.tone(700, 900, 0.05, "sine", 0.05); }
}
