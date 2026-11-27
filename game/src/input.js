// input.js — keyboard + mouse input, one job: turn raw events into
// edge-triggered intents (jumpPressed, duckHeld) and click points.

export class Input {
  constructor(canvas) {
    this.jumpQueued = false;
    this.duckHeld = false;
    this.clicks = []; // {x, y} in canvas coordinates, consumed by the game
    this.onPause = null;
    this.onMute = null;
    this.onAnyKey = null;
    this._keys = new Set();

    window.addEventListener("keydown", (e) => {
      if (e.repeat) return;
      const k = e.key;
      if (k === " " || k === "ArrowUp" || k === "w" || k === "W") {
        e.preventDefault();
        this.jumpQueued = true;
      }
      if (k === "ArrowDown" || k === "s" || k === "S") {
        e.preventDefault();
        this.duckHeld = true;
      }
      if (k === "p" || k === "P") { if (this.onPause) this.onPause(); }
      if (k === "m" || k === "M") { if (this.onMute) this.onMute(); }
      if (k === "Enter") this.jumpQueued = true;
      this._keys.add(k);
      if (this.onAnyKey) this.onAnyKey(k);
    });
    window.addEventListener("keyup", (e) => {
      const k = e.key;
      if (k === "ArrowDown" || k === "s" || k === "S") this.duckHeld = false;
      this._keys.delete(k);
    });
    canvas.addEventListener("pointerdown", (e) => {
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) * (canvas.width / r.width);
      const y = (e.clientY - r.top) * (canvas.height / r.height);
      this.clicks.push({ x, y });
      this.jumpQueued = true;
    });
    // Never let the page scroll while playing.
    window.addEventListener("keydown", (e) => {
      if ([" ", "ArrowUp", "ArrowDown"].includes(e.key)) e.preventDefault();
    });
  }

  consumeJump() {
    const j = this.jumpQueued;
    this.jumpQueued = false;
    return j;
  }

  consumeClicks() {
    const c = this.clicks;
    this.clicks = [];
    return c;
  }
}
