// main.js — browser bootstrap: size the canvas, run the frame loop,
// and honour ?shot=<scene> so screenshots pose exact game states.
// Default play is a real game from the title screen.

import { newGame, shotState } from './state.js';
import { tick } from './engine.js';
import { drawScene, STAGE_H, STAGE_W } from './render.js';
import { attachInput } from './input.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 1);

const state = shot ? shotState(shot) : newGame(seed);

function resize() {
  const scale = Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);
  canvas.style.width = Math.floor(STAGE_W * scale) + 'px';
  canvas.style.height = Math.floor(STAGE_H * scale) + 'px';
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = STAGE_W * dpr;
  canvas.height = STAGE_H * dpr;
}
window.addEventListener('resize', resize);
resize();

const pollSounds = shot ? null : attachInput(canvas, state);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) {
    tick(state, dt);
    if (pollSounds) pollSounds();
  } else {
    state.t += dt * 0.25; // gentle motion even in a posed scene
  }
  drawScene(ctx, state, canvas.width, canvas.height);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for curious players in the console; harmless in production.
window.glowfin = { state };
