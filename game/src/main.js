// main.js — boot: read the URL, build the state, start the loop.
// A plain run plays live: input is bound (with a full reload as the
// play-again restart) and each animation frame advances the clock,
// moves the gardener unless an overlay is up, and redraws. A
// ?shot=<scene> run instead builds the replayed frozen scene, draws
// it once, retitles the page after the scene, and raises the
// __SHOT_READY__ flag the screenshot capture waits for.
import { makeGarden } from './garden.js';
import { moveGardener } from './gardener.js';
import { bindInput } from './input.js';
import { draw } from './render.js';
import { replayShot } from './shots.js';

const canvas = document.querySelector('#garden');
const context = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 1) >>> 0;
const shot = replayShot(params.get('shot'), seed);
const state = shot ? shot.state : makeGarden(seed);
const keys = new Set();

if (shot) {
  document.title = shot.title;
  document.querySelector('meta[name="description"]').content = shot.title;
  canvas.dataset.scene = params.get('shot');
  draw(context, state);
  window.__SHOT_READY__ = true;
} else {
  bindInput(canvas, state, keys, () => location.reload());
  let previous = performance.now();
  const frame = now => {
    const delta = Math.min((now - previous) / 1000, 0.05);
    previous = now;
    state.clock += delta;
    if (!state.overlay) moveGardener(state.player, keys, delta);
    draw(context, state);
    requestAnimationFrame(frame);
  };
  draw(context, state);
  requestAnimationFrame(frame);
}
