// garden.js — assembling a fresh game state.
// One job: build the 24 plots (4 beds of 6) with their screen
// positions, place the gardener, stock the inventory, roll the year's
// weather and apply the first morning's rain, if any.
import { BEDS, PLOT_WIDTH, PLOT_HEIGHT } from './config.js';
import { makeInventory } from './inventory.js';
import { makeGardener } from './gardener.js';
import { beginWeather, makeWeather } from './weather.js';

export function makeGarden(seed = 1) {
  const state = {
    seed,
    plots: BEDS.flatMap(({ x, y }, bed) => Array.from({ length: 6 }, (_, i) => ({
      bed, x: x + 44 + i % 3 * (PLOT_WIDTH + 5),
      y: y + 31 + Math.floor(i / 3) * (PLOT_HEIGHT + 5),
      moisture: 0, plant: null,
    }))),
    player: makeGardener(),
    inventory: makeInventory(),
    date: 0,
    weather: makeWeather(seed),
    tool: 0,
    crop: 'radish',
    seedPanel: false,
    festivals: [],
    overlay: null,
    effect: null,
    message: 'Choose a seed and tend your beds.',
    clock: 0,
    frozen: false,
  };
  beginWeather(state);
  return state;
}
