// config.js — fixed geometry: canvas, beds, and clickable regions.
// Every module that draws or hit-tests imports these constants, so
// the picture and the pointer can never disagree about where a bed,
// a seed row or a button sits. The seed panel is sized to end at
// x = 691, just before the right rail begins at 699.
export const WIDTH = 960;
export const HEIGHT = 600;
export const DAYS = 14;
export const SEASONS = ['Spring', 'Summer', 'Autumn'];
export const TOOLS = ['Seeds', 'Watering Can', 'Hands'];
export const BEDS = [
  { x: 62, y: 177 },
  { x: 365, y: 177 },
  { x: 62, y: 354 },
  { x: 365, y: 354 },
];
export const PLOT_WIDTH = 74;
export const PLOT_HEIGHT = 47;
export const COTTAGE = { x: 28, y: 487, w: 125, h: 66 };
export const MARKET = { x: 527, y: 487, w: 132, h: 66 };
export const SEED_ROWS = { x: 720, y: 185, w: 216, h: 26 };
export const SEED_PANEL = {
  x: 429, y: 120, w: 262, h: 148, firstRow: 160, rowHeight: 24,
};
export const SELL_BUTTON = { x: 721, y: 489, w: 214, h: 33 };
export const SLEEP_BUTTON = { x: 721, y: 530, w: 214, h: 33 };

export function contains(rect, x, y) {
  const insideX = x >= rect.x && x <= rect.x + rect.w;
  const insideY = y >= rect.y && y <= rect.y + rect.h;
  return insideX && insideY;
}
