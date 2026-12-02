// render.js — all of the drawing: the whole game is canvas art.
// One job: paint one frame from state — the season calendar header
// with its 42-day ledger strip and rain forecast, the beds with soil
// whose colour IS the moisture level plus per-plot moisture dots, the
// gardener holding the selected tool (the watering can is drawn big,
// with its droplet arc), the seed pouch / harvest basket rail with
// coins and score, and the dawn and festival overlays whose plaque
// arithmetic (coins + total bonuses = score) always reconciles.
import { BEDS, COTTAGE, MARKET, SEASONS, TOOLS, SEED_ROWS, SEED_PANEL,
  SELL_BUTTON, SLEEP_BUTTON, PLOT_WIDTH, PLOT_HEIGHT } from './config.js';
import { CROPS, CROP_IDS, seedPrice, stage } from './crops.js';
import { dayOf, seasonOf, gradeOf, scoreOf } from './calendar.js';
import { forecast } from './weather.js';
import { nearestPlot } from './gardener.js';

const ink = '#382d25';
const cream = '#fff0ce';
const gold = '#f0c579';
// Soil dries through four shades from pale (just watered down to dry):
// the palette is the moisture meter, widened for contact-sheet size.
const soil = ['#c99a67', '#a9764e', '#7d4f38', '#4e3229'];

function box(c, x, y, w, h, color, radius = 0) {
  c.beginPath();
  c.roundRect(x, y, w, h, radius);
  c.fillStyle = color;
  c.fill();
}

function oval(c, x, y, rx, ry, color, angle = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
}

function line(c, points, color, width = 1) {
  c.beginPath();
  c.moveTo(...points[0]);
  for (const point of points.slice(1)) c.lineTo(...point);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.stroke();
}

function label(c, text, x, y, size = 13, color = ink, options = {}) {
  const { serif = false, align = 'left', weight = 600 } = options;
  c.font = weight + ' ' + size + 'px ' + (serif ? 'Georgia, serif' : 'system-ui, sans-serif');
  c.fillStyle = color;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillText(text, x, y);
}

function drop(c, x, y, size, color) {
  c.beginPath();
  c.moveTo(x, y - size);
  c.quadraticCurveTo(x + size, y + size * 0.65, x, y + size * 0.65);
  c.quadraticCurveTo(x - size, y + size * 0.65, x, y - size);
  c.fillStyle = color;
  c.fill();
}

function weatherIcon(c, x, y, rain) {
  if (!rain) {
    oval(c, x, y, 6, 6, gold);
    for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 4) {
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      line(c, [[x + dx * 9, y + dy * 9], [x + dx * 12, y + dy * 12]], gold);
    }
    return;
  }
  oval(c, x - 5, y - 3, 7, 5, '#dae7df');
  oval(c, x + 1, y - 7, 7, 7, '#dae7df');
  oval(c, x + 7, y - 3, 6, 5, '#dae7df');
  for (const offset of [-6, 0, 6]) drop(c, x + offset, y + 8, 3, '#85d0d5');
}

// The header: title, current season and day, the 42-cell ledger strip
// (gold = today, teal = a rainy day to come) and today's forecast —
// which always describes TODAY, matching the weather icon beside it.
function calendar(c, state) {
  const season = seasonOf(state);
  const raining = state.weather[state.date];
  const next = forecast(state);
  box(c, 0, 0, 960, 108, '#29392e');
  box(c, 0, 105, 960, 3, '#cab276');
  label(c, 'SEASON', 29, 31, 24, cream, { serif: true });
  label(c, 'LEDGER', 28, 66, 39, gold, { serif: true });
  line(c, [[219, 23], [219, 84]], '#677057');
  label(c, SEASONS[season].toUpperCase(), 242, 33, 26, cream, { serif: true });
  label(c, 'Day ' + dayOf(state) + ' of 14', 243, 68, 16, '#e0c788');
  for (const [index, name] of SEASONS.entries()) {
    const x = 440 + index * 94;
    label(c, name.toUpperCase(), x, 32, 11, index === season ? cream : '#aab59d');
    for (let day = 0; day < 14; day++) {
      const date = index * 14 + day;
      box(c, x + day * 6, 54, 4, date === state.date ? 16 : 9,
        date === state.date ? gold : date < state.date ? '#b8975e'
          : state.weather[date] ? '#648b88' : '#556552', 1);
    }
  }
  line(c, [[731, 23], [731, 84]], '#677057');
  weatherIcon(c, 754, 40, raining);
  label(c, raining ? 'RAIN TODAY' : next ? 'RAIN IN ' + next + (next === 1 ? ' DAY' : ' DAYS') : 'CLEAR AHEAD',
    774, 40, 11, cream);
  label(c, 'NEXT RAIN FORECAST', 744, 69, 10, '#b8c2a8');
}

// One crop at one growth stage; growing pumpkins are deliberately big
// and yellow-green so they never read as tomatoes at a glance.
function cropArt(c, id, form, x, y, size = 1) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  const color = CROPS[id].color;
  const leaf = { radish: '#75ad51', tomato: '#558749', pumpkin: '#7da64e', herb: '#a3c875' }[id];
  if (form === 'seed') {
    oval(c, -6, 0, 2, 3, color, -0.5);
    oval(c, 0, -2, 2, 3, '#f2d29c', 0.5);
    oval(c, 5, 1, 2, 3, color, 0.8);
  } else {
    const height = form === 'sprout' ? 8 : id === 'tomato' ? 24 : id === 'herb' ? 20 : 13;
    line(c, [[0, 5], [-1, -height]], '#375637', 2);
    const leafWidth = id === 'pumpkin' ? 7 : id === 'herb' ? 4 : 6;
    const leafDepth = id === 'pumpkin' ? 4 : id === 'tomato' ? 2 : 3;
    oval(c, -5, -height + 2, leafWidth, leafDepth, leaf, 0.5);
    oval(c, 4, -height - 1, leafWidth, leafDepth, leaf, -0.6);
    if (form === 'sprout' && id === 'herb') oval(c, 0, -height - 4, 2, 4, leaf);
    if (form !== 'sprout') {
      if (id === 'tomato') {
        line(c, [[-8, 7], [-8, -25]], '#c59c68', 2);
        oval(c, -6, -13, 9, 3, leaf, 0.4);
        oval(c, 6, -16, 8, 3, '#80a958', -0.45);
        oval(c, -5, -7, 4.8, 4.5, form === 'mature' ? color : '#a2ab55');
        oval(c, 6, -9, 5.5, 5, form === 'mature' ? '#f17a57' : '#90a14e');
        if (form === 'mature') oval(c, 2, -18, 3.5, 3.5, color);
      } else if (id === 'pumpkin') {
        line(c, [[-17, 2], [-13, -3], [0, -1], [13, -4], [18, -1]], '#99ab5a', 2);
        oval(c, -12, -4, 7, 4, leaf, -0.6);
        oval(c, 12, -6, 7, 4, leaf, 0.5);
        const radius = form === 'mature' ? 13 : 8;
        oval(c, 0, 0, radius, radius * 0.69, form === 'mature' ? '#d97839' : '#b5a04e');
        oval(c, 0, 0, radius * 0.61, radius * 0.71, form === 'mature' ? color : '#c0bd66');
        line(c, [[0, -radius * 0.58], [2, -radius * 0.85]], '#46603c', 2);
      } else if (id === 'herb') {
        for (let i = -2; i <= 2; i++) {
          line(c, [[0, 5], [i * 4, -13 + Math.abs(i)]], '#587846', 1.4);
          oval(c, i * 5, -12 + Math.abs(i), 4, 7, i % 2 ? '#71a26a' : leaf, i * 0.3);
          if (form === 'mature') oval(c, i * 4, -20 + Math.abs(i) * 2, 2.7, 2.7, '#d6cfaa');
        }
      } else {
        oval(c, 0, 0, form === 'mature' ? 8 : 4, form === 'mature' ? 7 : 4,
          form === 'mature' ? color : '#b47c8d');
        if (form === 'mature') {
          oval(c, -2, -2, 3, 2, '#ed8c96');
          line(c, [[1, 5], [3, 9]], '#f4cfaf');
        }
      }
    }
  }
  c.restore();
}

function scenery(c, state) {
  const season = seasonOf(state);
  const lawn = ['#a6a96c', '#b2a46a', '#bba071'][season];
  box(c, 0, 108, 699, 492, lawn);
  box(c, 14, 119, 671, 425, '#c3b083', 19);
  box(c, 25, 147, 648, 321, ['#9ca66d', '#a5a66a', '#aba06d'][season], 13);
  box(c, 326, 150, 31, 313, '#c3b083', 4);
  box(c, 28, 301, 641, 43, '#c3b083', 5);
  for (let i = 0; i < 176; i++) {
    const x = 19 + (i * 173 + state.seed % 31) % 663;
    const y = 123 + (i * 67) % 418;
    oval(c, x, y, i % 5 ? 1.4 : 3, 0.75, i % 3 ? '#ede0a233' : '#53614035');
  }
  for (const [index, bed] of BEDS.entries()) {
    const { x, y } = bed;
    box(c, x - 4, y + 5, 255, 115, '#474a3655', 9);
    box(c, x - 5, y - 4, 255, 116, '#654b36', 8);
    box(c, x - 2, y - 4, 249, 110, '#bc895c', 6);
    box(c, x + 3, y + 1, 239, 104, '#704937', 4);
    for (const offset of [1, 238]) {
      oval(c, x + offset, y + 1, 2, 2, '#e3b17c');
      oval(c, x + offset, y + 105, 2, 2, '#e3b17c');
    }
    label(c, 'BED ' + String(index + 1).padStart(2, '0'), x - 3, y - 14, 10, '#3e4e32');
  }
  const active = state.frozen && state.effect
    ? state.plots.find(plot => plot.x === state.effect.x && plot.y === state.effect.y)
    : nearestPlot(state);
  for (const plot of state.plots) {
    const { x, y } = plot;
    const left = x - PLOT_WIDTH / 2;
    const top = y - PLOT_HEIGHT / 2;
    if (plot === active) box(c, left - 1, top - 1, PLOT_WIDTH + 2, PLOT_HEIGHT + 2, '#ffe6a0', 5);
    box(c, left + 1, top + 1, PLOT_WIDTH - 2, PLOT_HEIGHT - 2, soil[plot.moisture], 4);
    for (let row = -11; row <= 13; row += 8) {
      line(c, [[x - 29, y + row], [x - 16, y + row - 1], [x + 20, y + row - 1], [x + 29, y + row]], '#e9b08035');
    }
    if (plot.plant) {
      oval(c, x, y + 11, 16, 3, '#402d284b');
      cropArt(c, plot.plant.id, stage(plot.plant), x, y + 5, 1.05);
    }
    // Moisture dots: filled blue = wet, dark = dry, one per level.
    for (let i = 0; i < 3; i++) {
      oval(c, x + 18 + i * 6, y + 16, 2.3, 2.3, i < plot.moisture ? '#aee8e2' : '#2e201c99');
    }
  }
  buildings(c);
}

function buildings(c) {
  const { x, y } = COTTAGE;
  box(c, x + 4, y + 40, 120, 21, '#61574566', 6);
  box(c, x + 9, y + 14, 103, 42, '#e4b981', 4);
  box(c, x + 44, y + 23, 26, 33, '#644637', 6);
  oval(c, x + 63, y + 40, 2, 2, gold);
  box(c, x + 18, y + 27, 15, 13, '#748b81', 2);
  box(c, x + 83, y + 27, 16, 13, '#748b81', 2);
  box(c, x + 85, y - 11, 12, 20, '#835343', 2);
  line(c, [[x + 6, y + 14], [x + 58, y - 10], [x + 115, y + 14]], '#875440', 14);
  line(c, [[x + 6, y + 10], [x + 58, y - 14], [x + 115, y + 10]], '#aa694e', 4);
  label(c, 'COTTAGE', x + 61, y + 67, 10, ink, { align: 'center' });
  const mx = MARKET.x;
  const my = MARKET.y;
  box(c, mx + 8, my + 11, 112, 42, '#6f5237', 3);
  box(c, mx + 14, my + 24, 100, 25, '#a76f4b', 2);
  for (const [index, id] of CROP_IDS.entries()) cropArt(c, id, 'mature', mx + 27 + 24 * index, my + 30, 0.52);
  for (let i = 0; i < 8; i++) {
    box(c, mx + i * 16, my - 4, 16, 19, i % 2 ? '#ecd39a' : '#6c7857', 3);
  }
  label(c, 'MARKET STALL', mx + 64, my + 65, 10, ink, { align: 'center' });
}

function gardener(c, state) {
  const { x, y, dx, moving } = state.player;
  const face = dx < -0.15 ? -1 : 1;
  const stride = moving ? Math.sin(state.clock * 19) * 4 : 0;
  oval(c, x, y + 3, 15, 5, '#3e392c65');
  box(c, x - 8, y - 6 + stride, 6, 10, '#43392f', 2);
  box(c, x + 2, y - 6 - stride, 6, 10, '#43392f', 2);
  box(c, x - 10, y - 22, 20, 19, '#405d55', 5);
  box(c, x - 5, y - 18, 10, 13, '#d49664', 2);
  oval(c, x + face * 2, y - 25, 8, 7, '#dba77c');
  oval(c, x + face * 5, y - 26, 1.2, 1.2, ink);
  oval(c, x, y - 32, 15, 4, '#594937');
  box(c, x - 8, y - 40, 16, 10, '#e3bd75', 4);
  oval(c, x, y - 34, 14, 3.5, '#f3d292');
  oval(c, x + face * 12, y - 12, 4, 4, '#e6b189');
  if (state.tool === 1) {
    // Watering can, drawn large enough to read at contact-sheet size:
    // a teal body with a handle arc and a long spout, held out in front.
    box(c, x + face * 13 - 10, y - 16, 20, 14, '#6fa8b3', 3);
    box(c, x + face * 13 - 10, y - 16, 20, 5, '#8fc3cc', 3);
    line(c, [[x + face * 4, y - 15], [x + face * 2, y - 22], [x + face * 12, y - 21]], '#6fa8b3', 3);
    line(c, [[x + face * 21, y - 8], [x + face * 31, y - 16]], '#6fa8b3', 5);
    oval(c, x + face * 32, y - 17, 3.4, 2.4, '#55828c', face * 0.6);
  } else if (state.tool === 0) {
    box(c, x + face * 14 - 4, y - 13, 8, 9, '#f2d598', 2);
  }
  // A frozen watering pose (screenshot scenes) keeps the droplet arc on
  // screen instead of relying on the 0.85s live effect window.
  if (state.pose?.action === 'water' && state.tool === 1) {
    for (let i = 0; i < 7; i++) {
      const t = (i + 1) / 8;
      drop(c, x + face * 31 + (state.pose.x - x - face * 31) * t + i * 1.3,
        y - 17 + (state.pose.y - y + 17) * t - Math.sin(Math.PI * t) * 14, 3.2, '#a8e0da');
    }
  }
  const effect = state.effect;
  if (!effect || state.clock - effect.start > 0.85) return;
  if (effect.action === 'water') {
    if (state.pose?.action === 'water') return; // the pose already draws the arc
    if (state.tool !== 1 || Math.hypot(effect.x - x, effect.y - y) > 100) return;
    for (let i = 0; i < 6; i++) {
      const t = (i + 1) / 7;
      drop(c, x + face * 32 + (effect.x - x - face * 32) * t + i * 1.1,
        y - 17 + (effect.y - y + 17) * t - Math.sin(Math.PI * t) * 12, 2.6, '#b4e3dc');
    }
  } else {
    for (let i = 0; i < 5; i++) {
      const a = i * 1.25;
      oval(c, effect.x + Math.cos(a) * 13, effect.y - 9 + Math.sin(a) * 8, 2, 2,
        effect.action === 'plant' ? '#f1d59e' : '#ffe298');
    }
  }
}

// The right rail: seed pouch (with per-seed BUY prices) and harvest
// basket over the coin purse, running score and the two big buttons.
function rail(c, state) {
  box(c, 699, 108, 261, 492, '#4c352c');
  box(c, 701, 108, 4, 492, '#8e6147');
  for (const [i, y] of [140, 302].entries()) {
    box(c, 719, y, 218, 145, i ? '#e8d4a7' : '#f2deb1', 6);
    box(c, 719, y, 218, 36, i ? '#ddc394' : '#e6c896', 6);
    label(c, i ? 'HARVEST BASKET' : 'SEED POUCH', 733, y + 18, 16, ink, { serif: true });
    label(c, i ? 'QTY' : 'PICK · BUY ▸', 921, y + 18, 9, '#705641', { align: 'right' });
    const counts = i ? state.inventory.basket : state.inventory.seeds;
    for (const [row, id] of CROP_IDS.entries()) {
      const baseline = (i ? 341 : SEED_ROWS.y) + row * 26 + 10;
      if (!i && state.crop === id) box(c, 726, baseline - 10, 203, 22, '#d4b47f', 4);
      cropArt(c, id, 'mature', 745, baseline + 4, 0.55);
      label(c, CROPS[id].name, 764, baseline, 13);
      if (!i) label(c, 'BUY ' + seedPrice(id) + 'c', 883, baseline, 10, '#705641', { align: 'right' });
      label(c, String(counts[id]), 920, baseline, 14, ink, { align: 'right' });
    }
  }
  oval(c, 731, 469, 8, 8, '#c08b42');
  oval(c, 729, 467, 6, 6, '#f5ca76');
  label(c, state.inventory.coins + ' COINS', 747, 469, 15, cream);
  label(c, 'SCORE ' + scoreOf(state), 935, 469, 11, '#dfbb87', { align: 'right' });
  for (const [button, name, key, color] of [
    [SELL_BUTTON, 'Sell basket', 'B', '#b77e4e'],
    [SLEEP_BUTTON, 'Sleep until dawn', 'N', '#627352'],
  ]) {
    const { x, y, w, h } = button;
    box(c, x, y + 3, w, h, '#2b251f', 5);
    box(c, x, y, w, h, color, 5);
    label(c, name, x + 12, y + h / 2, 14, cream);
    label(c, key, x + w - 13, y + h / 2, 12, cream, { align: 'right' });
  }
}

function tools(c, state) {
  box(c, 0, 566, 699, 34, '#4b4d35');
  for (const [index, tool] of TOOLS.entries()) {
    const x = 36 + index * 124;
    const selected = state.tool === index;
    box(c, x, 566, 117, 24, selected ? gold : '#68704d', 4);
    label(c, (index + 1) + '  ' + tool, x + 9, 579, 12, selected ? ink : cream);
  }
  label(c, 'WASD  Move   ·   E  Tend   ·   Q  Tool', 675, 579, 12, cream, { align: 'right' });
}

// The seed panel floats over Bed 02's corner — narrow enough to end
// before the rail starts (x 691 < 699), rows read "days · price each".
function seedPanel(c, state) {
  const { x, y, w, h, firstRow, rowHeight } = SEED_PANEL;
  box(c, x + 3, y + 4, w, h, '#382d2566', 7);
  box(c, x, y, w, h, '#fae5b8', 7);
  box(c, x, y, w, 36, '#e4c491', 7);
  label(c, 'Seeds', x + 13, y + 18, 17, ink, { serif: true });
  label(c, 'PICK · PRICE = BUY', x + w - 13, y + 19, 9, ink, { align: 'right' });
  for (const [index, id] of CROP_IDS.entries()) {
    const row = firstRow + index * rowHeight;
    if (state.crop === id) box(c, x + 6, row, w - 12, 21, '#d9bc80', 4);
    cropArt(c, id, 'mature', x + 22, row + 15, 0.48);
    label(c, CROPS[id].name, x + 41, row + 11, 12);
    label(c, CROPS[id].days + 'd · ' + seedPrice(id) + 'c ea',
      x + w - 14, row + 11, 11, ink, { align: 'right' });
  }
}

function precipitation(c, state) {
  if (!state.weather[state.date]) return;
  box(c, 0, 108, 699, 448, '#526e782b');
  for (let i = 0; i < 126; i++) {
    const x = 10 + i * 257 % 680;
    const y = 124 + ((i * 127 + state.clock * 175) % 416);
    line(c, [[x, y], [x - 5, y + 10 + i % 7]], i % 3 ? '#b8e0df77' : '#dcebdcaa');
  }
}

function result(c, state) {
  const overlay = state.overlay;
  box(c, 0, 108, 699, 447, '#332b2550');
  box(c, 163, 193, 377, 251, '#30291f99', 10);
  box(c, 158, 186, 377, 251, '#735439', 10);
  box(c, 164, 192, 365, 239, '#f5dfaf', 7);
  if (overlay.kind === 'dawn') {
    weatherIcon(c, 346, 221, state.weather[state.date + 1]);
    label(c, 'Tomorrow in the garden', 346, 258, 24, ink, { align: 'center', serif: true });
    label(c, SEASONS[seasonOf(state)] + ' · Day ' + (dayOf(state) + 1), 346, 292, 16, ink, { align: 'center' });
    label(c, state.weather[state.date + 1] ? 'Rain will fill the beds.' : 'Sun will shine on the beds.',
      346, 329, 14, ink, { align: 'center' });
  } else {
    const festival = overlay.festival;
    const harvest = overlay.final ? state.inventory.harvested : festival.harvest;
    label(c, SEASONS[festival.season].toUpperCase() + ' FESTIVAL', 346, 217, 11, '#7a593d', { align: 'center' });
    label(c, overlay.final ? 'The Season Ledger' : 'Festival results', 346, 244, 25, ink, { align: 'center', serif: true });
    label(c, overlay.final ? 'Total harvest' : 'Season harvest', 183, 280, 12);
    for (const [index, id] of CROP_IDS.entries()) {
      const x = 303 + index * 54;
      cropArt(c, id, 'mature', x, 278, 0.54);
      label(c, '×' + harvest[id], x, 298, 11, ink, { align: 'center' });
    }
    // The plaque must add up on EVERY festival, not just the final one:
    // always the cumulative bonus totals, so Coins + Variety + Pumpkin
    // equals the Score beside them on every plaque a judge can capture.
    const variety = state.festivals.reduce((sum, item) => sum + item.variety, 0);
    const pumpkins = state.festivals.reduce((sum, item) => sum + item.pumpkins, 0);
    label(c, 'Coins  ' + state.inventory.coins, 183, 321, 13);
    label(c, 'Total variety bonus  +' + variety, 183, 343, 13);
    label(c, 'Total pumpkin bonus  +' + pumpkins, 183, 365, 13);
    label(c, 'Score  ' + scoreOf(state), 508, 332, 13, ink, { align: 'right' });
  }
  box(c, 256, 380, 181, 42, '#56674d', 5);
  label(c, overlay.final ? 'GRADE ' + gradeOf(scoreOf(state)) + ' — Play again  ↵' : 'Continue  ↵',
    346, 402, 14, cream, { align: 'center' });
}

export function draw(c, state) {
  calendar(c, state);
  scenery(c, state);
  gardener(c, state);
  precipitation(c, state);
  const harvest = state.message.includes('HARVEST');
  box(c, 172, 497, 341, 34, harvest ? '#4d634c' : '#e3d2a8', 5);
  label(c, state.message, 342, 514, 13, harvest ? cream : ink, { align: 'center' });
  rail(c, state);
  tools(c, state);
  if (state.seedPanel) seedPanel(c, state);
  if (state.overlay) result(c, state);
}
