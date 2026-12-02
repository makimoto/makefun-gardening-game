// config.js — the garden's fixed geometry and shared layout constants.
// One job: every coordinate, bed position and clickable rectangle the
// other modules agree on lives here, so rendering and input never drift.
export const WIDTH = 960;
export const HEIGHT = 600;
export const DAYS = 14;
export const SEASONS = ['Spring', 'Summer', 'Autumn'];
export const TOOLS = ['Seeds', 'Watering Can', 'Hands'];
export const BEDS = [
  { x: 62, y: 177 }, { x: 365, y: 177 },
  { x: 62, y: 354 }, { x: 365, y: 354 },
];
export const PLOT_WIDTH = 74;
export const PLOT_HEIGHT = 47;
export const COTTAGE = { x: 28, y: 487, w: 125, h: 66 };
export const MARKET = { x: 527, y: 487, w: 132, h: 66 };
export const SEED_ROWS = { x: 720, y: 185, w: 216, h: 26 };
export const SEED_PANEL = { x: 429, y: 120, w: 262, h: 148, firstRow: 160, rowHeight: 24 };
export const SELL_BUTTON = { x: 721, y: 489, w: 214, h: 33 };
export const SLEEP_BUTTON = { x: 721, y: 530, w: 214, h: 33 };

// Point-in-rectangle test shared by every click target in input.js.
export function contains(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
