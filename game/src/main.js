// GOBBLE RUN — boot and frame loop.
// Wires input, sound, state and rendering together, runs the game at the
// display refresh rate, and exposes a small debug handle for live
// play-testing: window.__gobble lets a test driver start a run, read the
// live state, and switch on the autopilot (which only presses the same
// buttons a human player can press).
import { CONFIG } from './config.js';
import { Game } from './state.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { Sound } from './audio.js';

const canvas = document.getElementById('game');
canvas.width = CONFIG.canvasWidth;
canvas.height = CONFIG.canvasHeight;

const sound = new Sound();
const game = new Game(sound);
const renderer = new Renderer(canvas);
const input = new Input(canvas);
input.onFirstGesture = () => sound.ensure();

// The title screen needs a clock too, for its blinking prompt.
let last = performance.now();
function frame(now) {
  const dt = (now - last) / 1000;
  last = now;
  for (const action of input.drain()) {
    if (action === 'jump') {
      if (game.screen === 'title') game.start();
      else if (game.screen === 'playing') game.jump();
    } else if (action === 'hide') {
      if (game.screen === 'playing') game.toggleHide();
    } else if (action === 'pause') {
      if (game.screen === 'playing' || game.screen === 'paused') game.togglePause();
    } else if (action === 'restart') {
      if (game.screen === 'caught' || game.screen === 'escaped' || game.screen === 'paused') game.restart();
      else if (game.screen === 'title') game.start();
    } else if (action === 'mute') {
      sound.toggleMute();
    }
  }
  // Sprint is a hold, not a tap. The autopilot decides its own sprinting
  // inside update(), so human input must not overwrite it.
  if (game.screen === 'playing' && !game.autopilot) {
    game.sprinting = input.sprintHeld && game.stamina > CONFIG.sprintMin && !game.hidden;
  }
  game.runTime += dt;
  game.update(dt);
  renderer.render(game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Debug handle for live play-testing (screenshots, tuning checks).
window.__gobble = {
  game,
  start: () => game.start(),
  restart: () => game.restart(),
  setAutopilot: (on) => { game.autopilot = !!on; },
  snapshot: () => {
    const ahead = game.world.ahead(game.distance, 12);
    return {
      screen: game.screen,
      distance: Math.floor(game.distance),
      score: game.score,
      lives: game.lives,
      stamina: Math.round(game.stamina),
      gap: Math.round(game.farmer.gap * 10) / 10,
      farmerMode: game.farmer.mode,
      hidden: game.hidden,
      turkeyY: Math.round(game.turkeyY),
      stage: game.stageIndex + 1,
      runTime: Math.round(game.runTime * 10) / 10,
      nextHazards: ahead.hazards.map((h) => ({ kind: h.kind, d: Math.round((h.d - game.distance) * 10) / 10, state: h.state, t: h.kind === 'knife' ? Math.round(h.t * 100) / 100 : undefined })),
      nextHaystack: ahead.haystacks.length ? Math.round((ahead.haystacks[0].d - game.distance) * 10) / 10 : null,
    };
  },
};
