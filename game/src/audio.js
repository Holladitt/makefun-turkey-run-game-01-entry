// GOBBLE RUN — all sound is synthesized with the WebAudio API.
// No audio files, no network: every effect is a short oscillator blip.
export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  // The browser only lets audio start after a user gesture, so the context
  // is created lazily on the first sound request.
  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  // One short tone: frequency slides from `from` to `to` over `seconds`.
  blip(from, to, seconds, type, volume) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), now + seconds);
    gain.gain.setValueAtTime(volume || 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  jump() { this.blip(320, 640, 0.16, 'square', 0.07); }
  corn() { this.blip(880, 1320, 0.12, 'sine', 0.1); }
  hide() { this.blip(500, 240, 0.2, 'triangle', 0.09); }
  hit() { this.blip(220, 55, 0.35, 'sawtooth', 0.16); }
  spotted() { this.blip(660, 660, 0.12, 'square', 0.1); this.blip(520, 520, 0.12, 'square', 0.1); }
  knifeWarn() { this.blip(1400, 900, 0.18, 'sine', 0.06); }
  stage() { this.blip(392, 392, 0.12, 'triangle', 0.11); this.blip(523, 523, 0.12, 'triangle', 0.11); this.blip(659, 659, 0.2, 'triangle', 0.11); }
  caught() { this.blip(392, 98, 0.7, 'sawtooth', 0.14); }
  escaped() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => setTimeout(() => this.blip(n, n, 0.22, 'triangle', 0.12), i * 130));
  }
}
