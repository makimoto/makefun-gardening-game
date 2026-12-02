// weather.js — one seeded rain calendar for all 42 days.
// A tiny linear congruential generator keeps the year identical for
// every player of a seed — and identical between live play and the
// screenshot replays. Days 7 and 9 of each season are guaranteed
// rain; days 3, 5 and 12 rain about two times in three. forecast()
// answers "how many days until the next rain", and beginWeather()
// soaks every plot to full moisture on a rainy morning.
import { DAYS } from './config.js';

export function makeWeather(seed) {
  let state = seed >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const calendar = [];
  for (let index = 0; index < DAYS * 3; index++) {
    const day = index % DAYS + 1;
    const guaranteed = day === 7 || day === 9;
    const chance = [3, 5, 12].includes(day) && random() < 0.65;
    calendar.push(guaranteed || chance);
  }
  return calendar;
}

export function forecast(state) {
  const nextRain = state.weather.indexOf(true, state.date + 1);
  return nextRain < 0 ? null : nextRain - state.date;
}

export function beginWeather(state) {
  if (!state.weather[state.date]) return;
  for (const plot of state.plots) plot.moisture = 3;
}
