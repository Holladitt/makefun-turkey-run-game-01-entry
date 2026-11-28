// GOBBLE RUN — keyboard and mouse input.
// Space / ArrowUp / W: jump. ArrowDown / S: hide in a haystack (or drop
// out of one). Shift: sprint while stamina lasts. P: pause. R: restart
// from an end screen. M: mute. A mouse click jumps; clicking the pause
// corner pauses. Presses are queued as edge events so a tap is never lost
// between frames; holds are readable as a live set.
export class Input {
  constructor(canvas) {
    this.held = new Set();
    this.queue = [];
    this.onFirstGesture = null;
    const press = (action) => {
      this.queue.push(action);
      if (this.onFirstGesture) { const f = this.onFirstGesture; this.onFirstGesture = null; f(); }
    };
    const keyToAction = (code) => {
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') return 'jump';
      if (code === 'ArrowDown' || code === 'KeyS') return 'hide';
      if (code === 'KeyP' || code === 'Escape') return 'pause';
      if (code === 'KeyR' || code === 'Enter') return 'restart';
      if (code === 'KeyM') return 'mute';
      return null;
    };
    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      this.held.add(e.code);
      const action = keyToAction(e.code);
      if (action) press(action);
    });
    window.addEventListener('keyup', (e) => this.held.delete(e.code));
    window.addEventListener('blur', () => this.held.clear());
    canvas.addEventListener('pointerdown', (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (canvas.width / rect.width);
      const y = (e.clientY - rect.top) * (canvas.height / rect.height);
      // Top-right corner is the pause button; everywhere else jumps.
      if (x > canvas.width - 90 && y < 70) press('pause');
      else press('jump');
    });
  }

  get sprintHeld() {
    return this.held.has('ShiftLeft') || this.held.has('ShiftRight');
  }

  get hideHeld() {
    return this.held.has('ArrowDown') || this.held.has('KeyS');
  }

  // Drain all queued presses since the last frame, in order.
  drain() {
    const out = this.queue;
    this.queue = [];
    return out;
  }
}
