// input.js — keyboard and pointer controls, bound once at boot.
// Keys: WASD/arrows walk · Space/E tend the faced plot · Q or 1-3 pick
// a tool · R cycle the crop · Enter buy the selected seed (panel open)
// · B sell the basket · N sleep. Clicks: the sell and sleep buttons,
// the cottage and market, the seed pouch header (toggles the panel),
// seed rows, the tool bar, and the garden itself — clicking a plot
// walks the gardener over and tends it on arrival. A seed-row click
// only SELECTS its crop; spending coins takes the deliberate second
// target, the row's BUY price zone, so selection is always free.
import { COTTAGE, MARKET, PLOT_WIDTH, PLOT_HEIGHT, SEED_ROWS, SEED_PANEL,
  SELL_BUTTON, SLEEP_BUTTON, TOOLS, WIDTH, HEIGHT, contains } from './config.js';
import { continueDay, sleep } from './calendar.js';
import { buySeed, selectCrop, sell, tend } from './actions.js';
import { CROP_IDS } from './crops.js';
import { nearestPlot } from './gardener.js';
import { blip } from './audio.js';

const MOVE_KEYS = ['w', 'a', 's', 'd', 'arrowup', 'arrowleft', 'arrowdown', 'arrowright'];
const CONFIRM_KEYS = [' ', 'e', 'enter', 'n'];

export function bindInput(canvas, state, keys, onRestart = () => {}) {
  const tendAndBlip = plot => blip(tend(state, plot));
  const buyOrError = id => {
    if (!buySeed(state, id)) blip('error');
  };
  const chooseTool = index => {
    state.tool = index;
    state.seedPanel = index === 0;
  };

  window.addEventListener('keydown', event => {
    const key = event.key.toLowerCase();
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (MOVE_KEYS.includes(key) || key === ' ') event.preventDefault();
    if (MOVE_KEYS.includes(key)) keys.add(key);
    if (event.repeat) return;
    if (state.overlay) {
      if (!CONFIRM_KEYS.includes(key)) return;
      if (state.overlay.final) onRestart();
      else continueDay(state);
      return;
    }
    if (key === 'escape') state.seedPanel = false;
    if (key === 'enter' && state.seedPanel) buyOrError(state.crop);
    if (key === 'q') chooseTool((state.tool + 1) % TOOLS.length);
    if (['1', '2', '3'].includes(key)) chooseTool(Number(key) - 1);
    if (key === 'r') {
      const next = CROP_IDS[(CROP_IDS.indexOf(state.crop) + 1) % CROP_IDS.length];
      selectCrop(state, next);
      state.seedPanel = true;
    }
    if (key === 'b') sell(state);
    if (key === 'n') sleep(state);
    if (key === 'e' || key === ' ') {
      state.player.target = null;
      tendAndBlip(nearestPlot(state));
    }
  });
  window.addEventListener('keyup', event => keys.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointerdown', event => {
    const box = canvas.getBoundingClientRect();
    const x = (event.clientX - box.left) * WIDTH / box.width;
    const y = (event.clientY - box.top) * HEIGHT / box.height;
    if (state.overlay) {
      const hitContinue = contains({ x: 256, y: 380, w: 181, h: 42 }, x, y);
      if (hitContinue) {
        if (state.overlay.final) onRestart();
        else continueDay(state);
      }
      return;
    }
    if (contains(SELL_BUTTON, x, y) || contains(MARKET, x, y)) { sell(state); return; }
    if (contains(SLEEP_BUTTON, x, y) || contains(COTTAGE, x, y)) { sleep(state); return; }
    if (contains({ x: 719, y: 139, w: 218, h: 45 }, x, y)) {
      state.tool = 0;
      state.seedPanel = !state.seedPanel;
      return;
    }
    const rowHit = seedRowAt(state, x, y);
    if (rowHit) {
      selectCrop(state, rowHit.id);
      if (rowHit.inBuyZone) buyOrError(rowHit.id);
      return;
    }
    if (state.seedPanel && contains(SEED_PANEL, x, y)) {
      state.seedPanel = false;
      return;
    }
    if (y >= 554 && y <= 589 && x >= 36 && x <= 409) {
      chooseTool(Math.min(2, Math.floor((x - 36) / 124)));
      return;
    }
    if (x > 678 || x < 18 || y < 124 || y > 545) return;
    const plot = state.plots.find(p => Math.abs(p.x - x) <= PLOT_WIDTH / 2
      && Math.abs(p.y - y) <= PLOT_HEIGHT / 2);
    state.player.target = plot
      ? { x: plot.x - 24, y: plot.y + 23, arrive: () => {
        state.player.dx = 1;
        state.player.dy = -0.4;
        tendAndBlip(plot);
      } }
      : { x, y, arrive: () => {} };
  });
}

// Which seed row (pouch or open panel) a point falls in, and whether
// the point is on that row's BUY price zone rather than its name.
function seedRowAt(state, x, y) {
  for (const [index, id] of CROP_IDS.entries()) {
    const inPouch = contains({ ...SEED_ROWS, y: SEED_ROWS.y + index * SEED_ROWS.h }, x, y);
    const inPanel = state.seedPanel && contains({
      x: SEED_PANEL.x,
      y: SEED_PANEL.firstRow + index * SEED_PANEL.rowHeight,
      w: SEED_PANEL.w,
      h: SEED_PANEL.rowHeight,
    }, x, y);
    if (!inPouch && !inPanel) continue;
    const inBuyZone = inPanel
      ? x >= SEED_PANEL.x + SEED_PANEL.w - 70
      : x >= 838 && x <= 900;
    return { id, inBuyZone };
  }
  return null;
}
