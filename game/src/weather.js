import { DAYS } from './config.js';

export function makeWeather(seed) {
  let value = seed >>> 0;
  function next() {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  }
  return Array.from({ length: DAYS * 3 }, (_, index) => {
    const day = index % DAYS + 1;
    return day === 7 || day === 9 || ([3, 5, 12].includes(day) && next() < 0.65);
  });
}

export function forecast(state) {
  const next = state.weather.indexOf(true, state.date + 1);
  return next < 0 ? null : next - state.date;
}

export function beginWeather(state) {
  if (state.weather[state.date]) {
    for (const plot of state.plots) plot.moisture = 3;
  }
}
