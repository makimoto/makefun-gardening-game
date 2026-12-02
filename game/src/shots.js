// shots.js — screenshot scenes, replayed through the real rules.
// Each of the four captured scenes plays ONE shared timeline forward
// using the game's own actions — sow, water, sleep through nights,
// harvest, sell — and freezes at its moment. Every scene continues the
// same trunk, so seed pouch, basket and coin counts can only move one
// way between screenshots in date order: nothing is staged, and any
// broken rule breaks the replay loudly instead of posing for a photo.
import { makeGarden } from './garden.js';
import { continueDay, sleep } from './calendar.js';
import { selectCrop, sell, tend } from './actions.js';

const SCENE_TITLES = {
  cover: 'Spring watering',
  planting: 'Summer sowing',
  rain: 'Summer rain harvest',
  festival: 'Autumn festival',
};

export function replayShot(name, seed) {
  if (!Object.hasOwn(SCENE_TITLES, name)) return null;
  const state = makeGarden(seed);

  function tendAt(index, tool) {
    const plot = state.plots[index];
    state.tool = tool;
    state.player.x = plot.x - 39;
    state.player.y = plot.y + 23;
    state.player.dx = 1;
    state.player.dy = -0.4;
    if (!tend(state, plot)) throw new Error(`Shot replay: ${state.message}`);
  }
  function sow(id, ...indices) {
    selectCrop(state, id);
    indices.forEach(index => tendAt(index, 0));
  }
  function advanceTo(date) {
    while (state.date < date) {
      state.plots.forEach((plot, index) => {
        if (plot.plant && plot.moisture < 3) tendAt(index, 1);
      });
      sleep(state);
      continueDay(state);
    }
  }
  function pick(...indices) {
    indices.forEach(index => tendAt(index, 2));
  }

  // Spring trunk — shared by all four scenes.
  sow('radish', 0, 1, 3, 6, 13);
  sow('tomato', 7, 8, 9, 14, 15);
  sow('herb', 12, 16, 18, 19, 22);
  advanceTo(3);
  pick(0, 6);
  sell(state);
  pick(13);
  sow('pumpkin', 2, 10, 20, 21);
  advanceTo(5);
  pick(12, 18, 22);
  sow('radish', 0, 4, 17);

  if (name === 'cover') {
    // Freeze mid-watering: the pose holds the droplet arc on screen.
    tendAt(14, 1);
    const plot = state.plots[14];
    state.pose = { action: 'water', x: plot.x, y: plot.y };
  } else {
    advanceTo(13);
    pick(1, 3, 7, 9, 15, 16, 19, 20);
    pick(0, 4, 17);
    sell(state);
    advanceTo(14);
    sow('tomato', 1, 3, 6, 15);
    sow('herb', 0, 5, 7, 17, 23);
    advanceTo(15);
    sow('pumpkin', 13);
    if (name === 'planting') {
      state.seedPanel = true;
    } else {
      // Mid-season beat: a herb cut is sold and radish sown, so coins,
      // score and pouch counts visibly move between the planting and
      // rain frames (AWS Quick: identical numbers over 7 days staged).
      advanceTo(19);
      pick(5, 23);
      sell(state);
      sow('radish', 4, 20);
      advanceTo(22);
      pick(6);
      if (name === 'festival') {
        pick(0, 1, 3, 4, 5, 7, 8, 10, 12, 14, 15, 17, 18, 20, 22, 23);
        sell(state);
        advanceTo(27);
        pick(0, 7, 16, 17);
        sell(state);
        advanceTo(28);
        sow('radish', 0, 3, 6, 9);
        sow('tomato', 4, 7, 15);
        sow('herb', 12, 16, 18);
        sow('pumpkin', 5, 11, 20, 23);
        advanceTo(38);
        pick(0, 3, 4, 6, 7, 9, 12, 15, 16, 18, 20);
        sell(state);
        sow('radish', 0, 3, 6, 9);
        advanceTo(41);
        pick(6, 12);
        sleep(state);
      }
    }
  }
  state.frozen = true;
  return { state, title: `Season Ledger · ${SCENE_TITLES[name]}` };
}
