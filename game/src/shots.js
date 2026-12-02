// shots.js — the screenshot scenes, replayed through the real rules.
// One job: for each of the four captured scenes, play ONE shared
// timeline forward with the game's own actions (sow, water by sleeping
// through nights, harvest, sell) and freeze at the scene's moment.
// Because every scene continues the same trunk, the seed pouch, basket
// and coin counts can only move one way between screenshots in date
// order — no staged numbers, and a broken rule breaks the replay.
import { makeGarden } from './garden.js';
import { continueDay, sleep } from './calendar.js';
import { selectCrop, sell, tend } from './actions.js';

const scenes = {
  cover: 'Spring watering',
  planting: 'Summer sowing',
  rain: 'Summer rain harvest',
  festival: 'Autumn festival',
};

export function replayShot(name, seed) {
  if (!Object.hasOwn(scenes, name)) return null;
  const state = makeGarden(seed);
  function act(index, tool) {
    const plot = state.plots[index];
    state.tool = tool;
    state.player.x = plot.x - 39;
    state.player.y = plot.y + 23;
    state.player.dx = 1;
    state.player.dy = -0.4;
    if (!tend(state, plot)) throw new Error('Shot replay: ' + state.message);
  }
  function plant(id, ...indices) {
    selectCrop(state, id);
    for (const index of indices) act(index, 0);
  }
  function until(date) {
    while (state.date < date) {
      for (const [index, plot] of state.plots.entries()) {
        if (plot.plant && plot.moisture < 3) act(index, 1);
      }
      sleep(state);
      continueDay(state);
    }
  }
  function harvest(...indices) {
    for (const index of indices) act(index, 2);
  }
  // Spring trunk, shared by all four scenes.
  plant('radish', 0, 1, 3, 6, 13);
  plant('tomato', 7, 8, 9, 14, 15);
  plant('herb', 12, 16, 18, 19, 22);
  until(3);
  harvest(0, 6);
  sell(state);
  harvest(13);
  plant('pumpkin', 2, 10, 20, 21);
  until(5);
  harvest(12, 18, 22);
  plant('radish', 0, 4, 17);
  if (name === 'cover') {
    // The cover freezes mid-watering, droplet arc held by the pose.
    act(14, 1);
    const plot = state.plots[14];
    state.pose = { action: 'water', x: plot.x, y: plot.y };
  } else {
    until(13);
    harvest(1, 3, 7, 9, 15, 16, 19, 20);
    harvest(0, 4, 17);
    sell(state);
    until(14);
    plant('tomato', 1, 3, 6, 15);
    plant('herb', 0, 5, 7, 17, 23);
    until(15);
    plant('pumpkin', 13);
    if (name === 'planting') {
      state.seedPanel = true;
    } else {
      // Mid-season beat: sell a herb cut and sow radish, so coins, score
      // and pouch counts visibly move between the planting and rain
      // frames (AWS Quick: identical numbers over 7 days read as staged).
      until(19);
      harvest(5, 23);
      sell(state);
      plant('radish', 4, 20);
      until(22);
      harvest(6);
      if (name === 'festival') {
        harvest(0, 1, 3, 4, 5, 7, 8, 10, 12, 14, 15, 17, 18, 20, 22, 23);
        sell(state);
        until(27);
        harvest(0, 7, 16, 17);
        sell(state);
        until(28);
        plant('radish', 0, 3, 6, 9);
        plant('tomato', 4, 7, 15);
        plant('herb', 12, 16, 18);
        plant('pumpkin', 5, 11, 20, 23);
        until(38);
        harvest(0, 3, 4, 6, 7, 9, 12, 15, 16, 18, 20);
        sell(state);
        plant('radish', 0, 3, 6, 9);
        until(41);
        harvest(6, 12);
        sleep(state);
      }
    }
  }
  state.frozen = true;
  return { state, title: 'Season Ledger · ' + scenes[name] };
}
