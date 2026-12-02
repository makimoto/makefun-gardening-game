// garden.js — assembling the initial state of a run.
// Plots are laid out from the bed rectangles: six per bed in two rows
// of three, each starting dry and empty. The gardener spawns between
// the beds, the pouch starts full, the weather is rolled for the
// whole year, and the first morning's rain — if the year opens with
// any — is applied before the player ever sees the garden.
import { BEDS, PLOT_WIDTH, PLOT_HEIGHT } from './config.js';
import { makeInventory } from './inventory.js';
import { makeGardener } from './gardener.js';
import { beginWeather, makeWeather } from './weather.js';

function layOutPlots() {
  const plots = [];
  BEDS.forEach(({ x, y }, bed) => {
    for (let i = 0; i < 6; i++) {
      plots.push({
        bed,
        x: x + 44 + i % 3 * (PLOT_WIDTH + 5),
        y: y + 31 + Math.floor(i / 3) * (PLOT_HEIGHT + 5),
        moisture: 0,
        plant: null,
      });
    }
  });
  return plots;
}

export function makeGarden(seed = 1) {
  const state = {
    seed,
    plots: layOutPlots(),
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
