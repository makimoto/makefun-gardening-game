// main.js — the entry point: boot the garden, run the frame loop.
// One job: read the seed (and optional screenshot scene) from the URL,
// build the state, then either freeze a replayed scene for capture or
// run live play — keyboard movement, one draw per animation frame.
import { makeGarden } from './garden.js';
import { moveGardener } from './gardener.js';
import { bindInput } from './input.js';
import { draw } from './render.js';
import { replayShot } from './shots.js';

const canvas = document.querySelector('#garden');
const context = canvas.getContext('2d');
const query = new URLSearchParams(location.search);
const seed = Number(query.get('seed') ?? 1) >>> 0;
const shot = replayShot(query.get('shot'), seed);
const state = shot ? shot.state : makeGarden(seed);
const keys = new Set();

if (shot) {
  document.title = shot.title;
  document.querySelector('meta[name="description"]').content = shot.title;
  canvas.dataset.scene = query.get('shot');
  draw(context, state);
  window.__SHOT_READY__ = true;
} else {
  bindInput(canvas, state, keys, () => location.reload());
  let last = performance.now();
  function frame(now) {
    const delta = Math.min((now - last) / 1000, 0.05);
    last = now;
    state.clock += delta;
    if (!state.overlay) moveGardener(state.player, keys, delta);
    draw(context, state);
    requestAnimationFrame(frame);
  }
  draw(context, state);
  requestAnimationFrame(frame);
}
