// calendar.js — days, seasons, festivals and the score.
// One job: advance time when the gardener sleeps. A normal night grows
// every watered plant, dries un-rained soil by one, and rolls the
// weather forward; the night after day 14 instead holds the season
// festival, banking +12 per crop type harvested that season and, in
// Autumn, +8 per pumpkin — the "season ledger" the game is named for.
import { DAYS, SEASONS } from './config.js';
import { grow } from './crops.js';
import { cropCounts } from './inventory.js';
import { beginWeather } from './weather.js';

export const dayOf = state => state.date % DAYS + 1;
export const seasonOf = state => Math.floor(state.date / DAYS);
// The score is always coins plus every festival bonus banked so far,
// so the running total on screen never disagrees with the plaques.
export const scoreOf = state => state.inventory.coins
  + state.festivals.reduce((sum, festival) => sum + festival.variety + festival.pumpkins, 0);

export function gradeOf(score) {
  if (score >= 330) return 'A';
  if (score >= 220) return 'B';
  if (score >= 130) return 'C';
  return 'D';
}

// Sleeping ends the day: a festival overlay on a season's last night,
// a dawn summary otherwise. The advance itself happens in continueDay.
export function sleep(state) {
  if (state.overlay) return;
  state.seedPanel = false;
  state.player.target = null;
  state.player.moving = false;
  state.effect = null;
  if (dayOf(state) === DAYS) {
    const season = seasonOf(state);
    const harvest = { ...state.inventory.seasonal };
    const festival = {
      harvest, season,
      variety: Object.values(harvest).filter(count => count > 0).length * 12,
      pumpkins: season === 2 ? harvest.pumpkin * 8 : 0,
    };
    state.festivals.push(festival);
    state.overlay = { kind: 'festival', festival, final: season === SEASONS.length - 1 };
    return;
  }
  state.overlay = { kind: 'dawn' };
}

export function continueDay(state) {
  if (!state.overlay || state.overlay.final) return;
  const newSeason = state.overlay.kind === 'festival';
  for (const plot of state.plots) {
    grow(plot);
    if (!state.weather[state.date]) plot.moisture = Math.max(0, plot.moisture - 1);
  }
  state.date++;
  beginWeather(state);
  if (newSeason) state.inventory.seasonal = cropCounts();
  state.message = state.weather[state.date] ? 'Rain filled every bed to 3 moisture.' : 'A new day in the garden.';
  state.overlay = null;
}
