// input.js — keyboard and pointer controls.
// One job: translate keys and clicks into game actions. WASD/arrows
// walk, Space/E tends the faced plot, Q or 1-3 switches tool, R cycles
// the crop, B sells, N sleeps, Enter buys the selected seed while the
// seed panel is open. Clicking a plot walks the gardener over and
// tends it on arrival; clicking a seed row only SELECTS the crop —
// buying is the separate, deliberate click on its BUY price zone.
import { COTTAGE, MARKET, PLOT_WIDTH, PLOT_HEIGHT, SEED_ROWS, SEED_PANEL,
  SELL_BUTTON, SLEEP_BUTTON, TOOLS, WIDTH, HEIGHT, contains } from './config.js';
import { continueDay, sleep } from './calendar.js';
import { buySeed, selectCrop, sell, tend } from './actions.js';
import { CROP_IDS } from './crops.js';
import { nearestPlot } from './gardener.js';
import { blip } from './audio.js';

export function bindInput(canvas, state, keys, onRestart = () => {}) {
  const moveKeys = ['w', 'a', 's', 'd', 'arrowup', 'arrowleft', 'arrowdown', 'arrowright'];
  const use = plot => blip(tend(state, plot));
  const buy = id => {
    if (!buySeed(state, id)) blip('error');
  };
  const setTool = index => {
    state.tool = index;
    state.seedPanel = index === 0;
  };
  window.addEventListener('keydown', event => {
    const key = event.key.toLowerCase();
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (moveKeys.includes(key) || key === ' ') event.preventDefault();
    if (moveKeys.includes(key)) keys.add(key);
    if (event.repeat) return;
    if (state.overlay) {
      if (state.overlay.final) { if ([' ', 'e', 'enter', 'n'].includes(key)) onRestart(); return; }
      if ([' ', 'e', 'enter', 'n'].includes(key)) continueDay(state);
      return;
    }
    if (key === 'escape') state.seedPanel = false;
    if (key === 'enter' && state.seedPanel) buy(state.crop);
    if (key === 'q') setTool((state.tool + 1) % TOOLS.length);
    if (['1', '2', '3'].includes(key)) setTool(Number(key) - 1);
    if (key === 'r') {
      selectCrop(state, CROP_IDS[(CROP_IDS.indexOf(state.crop) + 1) % CROP_IDS.length]);
      state.seedPanel = true;
    }
    if (key === 'b') sell(state);
    if (key === 'n') sleep(state);
    if (key === 'e' || key === ' ') {
      state.player.target = null;
      use(nearestPlot(state));
    }
  });
  window.addEventListener('keyup', event => keys.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('pointerdown', event => {
    const box = canvas.getBoundingClientRect();
    const x = (event.clientX - box.left) * WIDTH / box.width;
    const y = (event.clientY - box.top) * HEIGHT / box.height;
    if (state.overlay) {
      if (contains({ x: 256, y: 380, w: 181, h: 42 }, x, y)) {
        if (state.overlay.final) onRestart(); else continueDay(state);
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
    for (const [index, id] of CROP_IDS.entries()) {
      const inPouch = contains({ ...SEED_ROWS, y: SEED_ROWS.y + index * SEED_ROWS.h }, x, y);
      const inPanel = state.seedPanel && contains({
        x: SEED_PANEL.x, y: SEED_PANEL.firstRow + index * SEED_PANEL.rowHeight,
        w: SEED_PANEL.w, h: SEED_PANEL.rowHeight,
      }, x, y);
      if (inPouch || inPanel) {
        // Row click = select only (free). The BUY price zone — or Enter
        // with the panel open — is the one place a click spends coins.
        selectCrop(state, id);
        const buyZone = inPanel ? x >= SEED_PANEL.x + SEED_PANEL.w - 70 : x >= 838 && x <= 900;
        if (buyZone) buy(id);
        return;
      }
    }
    if (state.seedPanel && contains(SEED_PANEL, x, y)) {
      state.seedPanel = false;
      return;
    }
    if (y >= 554 && y <= 589 && x >= 36 && x <= 409) {
      setTool(Math.min(2, Math.floor((x - 36) / 124)));
      return;
    }
    if (x > 678 || x < 18 || y < 124 || y > 545) return;
    const plot = state.plots.find(plot => Math.abs(plot.x - x) <= PLOT_WIDTH / 2
      && Math.abs(plot.y - y) <= PLOT_HEIGHT / 2);
    state.player.target = plot
      ? { x: plot.x - 24, y: plot.y + 23, arrive: () => {
        state.player.dx = 1;
        state.player.dy = -0.4;
        use(plot);
      } }
      : { x, y, arrive: () => {} };
  });
}
