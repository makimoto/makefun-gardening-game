// calendar.js — time: days, seasons, festivals, score and grade.
// Sleeping opens an overlay; confirming it advances the world one
// night — every sufficiently watered plant grows, soil that saw no
// rain dries by one, and the next morning's weather is applied. On a
// season's final night the overlay is the festival instead: +12 per
// crop type harvested that season, plus +8 per pumpkin in Autumn.
// The score is coins plus all banked festival bonuses, at all times.
import { DAYS, SEASONS } from './config.js';
import { grow } from './crops.js';
import { cropCounts } from './inventory.js';
import { beginWeather } from './weather.js';

export const dayOf = state => state.date % DAYS + 1;
export const seasonOf = state => Math.floor(state.date / DAYS);
export const scoreOf = state => state.inventory.coins
  + state.festivals.reduce((total, f) => total + f.variety + f.pumpkins, 0);

export function gradeOf(score) {
  if (score >= 330) return 'A';
  if (score >= 220) return 'B';
  if (score >= 130) return 'C';
  return 'D';
}

export function sleep(state) {
  if (state.overlay) return;
  state.seedPanel = false;
  state.player.target = null;
  state.player.moving = false;
  state.effect = null;
  const isSeasonFinale = dayOf(state) === DAYS;
  if (!isSeasonFinale) {
    state.overlay = { kind: 'dawn' };
    return;
  }
  const season = seasonOf(state);
  const harvest = { ...state.inventory.seasonal };
  const typesHarvested = Object.values(harvest).filter(count => count > 0).length;
  const festival = {
    harvest,
    season,
    variety: typesHarvested * 12,
    pumpkins: season === 2 ? harvest.pumpkin * 8 : 0,
  };
  state.festivals.push(festival);
  state.overlay = { kind: 'festival', festival, final: season === SEASONS.length - 1 };
}

export function continueDay(state) {
  if (!state.overlay || state.overlay.final) return;
  const seasonTurns = state.overlay.kind === 'festival';
  for (const plot of state.plots) {
    grow(plot);
    const rainedToday = state.weather[state.date];
    if (!rainedToday) plot.moisture = Math.max(0, plot.moisture - 1);
  }
  state.date += 1;
  beginWeather(state);
  if (seasonTurns) state.inventory.seasonal = cropCounts();
  state.message = state.weather[state.date]
    ? 'Rain filled every bed to 3 moisture.'
    : 'A new day in the garden.';
  state.overlay = null;
}
