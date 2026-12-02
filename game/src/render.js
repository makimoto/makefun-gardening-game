// render.js — painting: everything the player sees is drawn here.
// The frame is composed back to front: season header (title, the
// 42-cell ledger strip, rain forecast), lawn and beds (soil colour is
// the moisture level, with one dot per level beside each plant), the
// gardener and held tool, weather, the message strip, the right rail
// (seed pouch, harvest basket, coins, score, buttons), the tool bar,
// and finally the seed panel and any dawn/festival overlay. Festival
// plaques always show cumulative bonuses, so their arithmetic —
// coins + variety + pumpkin = score — reconciles in every frame.
import { BEDS, COTTAGE, MARKET, SEASONS, TOOLS, SEED_ROWS, SEED_PANEL,
  SELL_BUTTON, SLEEP_BUTTON, PLOT_WIDTH, PLOT_HEIGHT } from './config.js';
import { CROPS, CROP_IDS, seedPrice, stage } from './crops.js';
import { dayOf, seasonOf, gradeOf, scoreOf } from './calendar.js';
import { forecast } from './weather.js';
import { nearestPlot } from './gardener.js';

const INK = '#382d25';
const CREAM = '#fff0ce';
const GOLD = '#f0c579';
const SOIL_BY_MOISTURE = ['#c99a67', '#a9764e', '#7d4f38', '#4e3229'];
const LEAF_BY_CROP = { radish: '#75ad51', tomato: '#558749', pumpkin: '#7da64e', herb: '#a3c875' };

function rect(ctx, x, y, w, h, color, radius = 0) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = color;
  ctx.fill();
}

function disc(ctx, x, y, rx, ry, color, angle = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function stroke(ctx, points, color, width = 1) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (const [px, py] of points.slice(1)) ctx.lineTo(px, py);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function text(ctx, value, x, y, size = 13, color = INK, options = {}) {
  const { serif = false, align = 'left', weight = 600 } = options;
  ctx.font = `${weight} ${size}px ${serif ? 'Georgia, serif' : 'system-ui, sans-serif'}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function droplet(ctx, x, y, size, color) {
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x + size, y + size * 0.65, x, y + size * 0.65);
  ctx.quadraticCurveTo(x - size, y + size * 0.65, x, y - size);
  ctx.fillStyle = color;
  ctx.fill();
}

function skyIcon(ctx, x, y, rain) {
  if (rain) {
    disc(ctx, x - 5, y - 3, 7, 5, '#dae7df');
    disc(ctx, x + 1, y - 7, 7, 7, '#dae7df');
    disc(ctx, x + 7, y - 3, 6, 5, '#dae7df');
    for (const offset of [-6, 0, 6]) droplet(ctx, x + offset, y + 8, 3, '#85d0d5');
    return;
  }
  disc(ctx, x, y, 6, 6, GOLD);
  for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 4) {
    const ux = Math.cos(angle);
    const uy = Math.sin(angle);
    stroke(ctx, [[x + ux * 9, y + uy * 9], [x + ux * 12, y + uy * 12]], GOLD);
  }
}

function drawCrop(ctx, id, form, x, y, size = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  const color = CROPS[id].color;
  const leaf = LEAF_BY_CROP[id];
  if (form === 'seed') {
    disc(ctx, -6, 0, 2, 3, color, -0.5);
    disc(ctx, 0, -2, 2, 3, '#f2d29c', 0.5);
    disc(ctx, 5, 1, 2, 3, color, 0.8);
    ctx.restore();
    return;
  }
  const height = form === 'sprout' ? 8 : id === 'tomato' ? 24 : id === 'herb' ? 20 : 13;
  stroke(ctx, [[0, 5], [-1, -height]], '#375637', 2);
  const leafW = id === 'pumpkin' ? 7 : id === 'herb' ? 4 : 6;
  const leafD = id === 'pumpkin' ? 4 : id === 'tomato' ? 2 : 3;
  disc(ctx, -5, -height + 2, leafW, leafD, leaf, 0.5);
  disc(ctx, 4, -height - 1, leafW, leafD, leaf, -0.6);
  if (form === 'sprout' && id === 'herb') disc(ctx, 0, -height - 4, 2, 4, leaf);
  if (form === 'growing' || form === 'mature') {
    if (id === 'tomato') drawTomatoFruit(ctx, form, color, leaf);
    else if (id === 'pumpkin') drawPumpkinFruit(ctx, form, color, leaf);
    else if (id === 'herb') drawHerbSprigs(ctx, form, leaf);
    else drawRadishRoot(ctx, form, color);
  }
  ctx.restore();
}

function drawTomatoFruit(ctx, form, color, leaf) {
  const ripe = form === 'mature';
  stroke(ctx, [[-8, 7], [-8, -25]], '#c59c68', 2);
  disc(ctx, -6, -13, 9, 3, leaf, 0.4);
  disc(ctx, 6, -16, 8, 3, '#80a958', -0.45);
  disc(ctx, -5, -7, 4.8, 4.5, ripe ? color : '#a2ab55');
  disc(ctx, 6, -9, 5.5, 5, ripe ? '#f17a57' : '#90a14e');
  if (ripe) disc(ctx, 2, -18, 3.5, 3.5, color);
}

function drawPumpkinFruit(ctx, form, color, leaf) {
  const ripe = form === 'mature';
  const radius = ripe ? 13 : 8;
  stroke(ctx, [[-17, 2], [-13, -3], [0, -1], [13, -4], [18, -1]], '#99ab5a', 2);
  disc(ctx, -12, -4, 7, 4, leaf, -0.6);
  disc(ctx, 12, -6, 7, 4, leaf, 0.5);
  disc(ctx, 0, 0, radius, radius * 0.69, ripe ? '#d97839' : '#b5a04e');
  disc(ctx, 0, 0, radius * 0.61, radius * 0.71, ripe ? color : '#c0bd66');
  stroke(ctx, [[0, -radius * 0.58], [2, -radius * 0.85]], '#46603c', 2);
}

function drawHerbSprigs(ctx, form, leaf) {
  for (let i = -2; i <= 2; i++) {
    stroke(ctx, [[0, 5], [i * 4, -13 + Math.abs(i)]], '#587846', 1.4);
    disc(ctx, i * 5, -12 + Math.abs(i), 4, 7, i % 2 ? '#71a26a' : leaf, i * 0.3);
    if (form === 'mature') disc(ctx, i * 4, -20 + Math.abs(i) * 2, 2.7, 2.7, '#d6cfaa');
  }
}

function drawRadishRoot(ctx, form, color) {
  const ripe = form === 'mature';
  disc(ctx, 0, 0, ripe ? 8 : 4, ripe ? 7 : 4, ripe ? color : '#b47c8d');
  if (!ripe) return;
  disc(ctx, -2, -2, 3, 2, '#ed8c96');
  stroke(ctx, [[1, 5], [3, 9]], '#f4cfaf');
}

function drawHeader(ctx, state) {
  const season = seasonOf(state);
  const raining = state.weather[state.date];
  const ahead = forecast(state);
  rect(ctx, 0, 0, 960, 108, '#29392e');
  rect(ctx, 0, 105, 960, 3, '#cab276');
  text(ctx, 'SEASON', 29, 31, 24, CREAM, { serif: true });
  text(ctx, 'LEDGER', 28, 66, 39, GOLD, { serif: true });
  stroke(ctx, [[219, 23], [219, 84]], '#677057');
  text(ctx, SEASONS[season].toUpperCase(), 242, 33, 26, CREAM, { serif: true });
  text(ctx, `Day ${dayOf(state)} of 14`, 243, 68, 16, '#e0c788');
  SEASONS.forEach((name, index) => {
    const x = 440 + index * 94;
    text(ctx, name.toUpperCase(), x, 32, 11, index === season ? CREAM : '#aab59d');
    for (let day = 0; day < 14; day++) {
      const date = index * 14 + day;
      const cellColor = date === state.date ? GOLD
        : date < state.date ? '#b8975e'
        : state.weather[date] ? '#648b88' : '#556552';
      rect(ctx, x + day * 6, 54, 4, date === state.date ? 16 : 9, cellColor, 1);
    }
  });
  stroke(ctx, [[731, 23], [731, 84]], '#677057');
  skyIcon(ctx, 754, 40, raining);
  const forecastLine = raining ? 'RAIN TODAY'
    : ahead ? `RAIN IN ${ahead} DAY${ahead === 1 ? '' : 'S'}`
    : 'CLEAR AHEAD';
  text(ctx, forecastLine, 774, 40, 11, CREAM);
  text(ctx, 'NEXT RAIN FORECAST', 744, 69, 10, '#b8c2a8');
}

function drawBuildings(ctx) {
  const { x, y } = COTTAGE;
  rect(ctx, x + 4, y + 40, 120, 21, '#61574566', 6);
  rect(ctx, x + 9, y + 14, 103, 42, '#e4b981', 4);
  rect(ctx, x + 44, y + 23, 26, 33, '#644637', 6);
  disc(ctx, x + 63, y + 40, 2, 2, GOLD);
  rect(ctx, x + 18, y + 27, 15, 13, '#748b81', 2);
  rect(ctx, x + 83, y + 27, 16, 13, '#748b81', 2);
  rect(ctx, x + 85, y - 11, 12, 20, '#835343', 2);
  stroke(ctx, [[x + 6, y + 14], [x + 58, y - 10], [x + 115, y + 14]], '#875440', 14);
  stroke(ctx, [[x + 6, y + 10], [x + 58, y - 14], [x + 115, y + 10]], '#aa694e', 4);
  text(ctx, 'COTTAGE', x + 61, y + 67, 10, INK, { align: 'center' });
  const mx = MARKET.x;
  const my = MARKET.y;
  rect(ctx, mx + 8, my + 11, 112, 42, '#6f5237', 3);
  rect(ctx, mx + 14, my + 24, 100, 25, '#a76f4b', 2);
  CROP_IDS.forEach((id, index) => drawCrop(ctx, id, 'mature', mx + 27 + 24 * index, my + 30, 0.52));
  for (let i = 0; i < 8; i++) {
    rect(ctx, mx + i * 16, my - 4, 16, 19, i % 2 ? '#ecd39a' : '#6c7857', 3);
  }
  text(ctx, 'MARKET STALL', mx + 64, my + 65, 10, INK, { align: 'center' });
}

function drawScenery(ctx, state) {
  const season = seasonOf(state);
  const lawnTone = ['#a6a96c', '#b2a46a', '#bba071'][season];
  const fieldTone = ['#9ca66d', '#a5a66a', '#aba06d'][season];
  rect(ctx, 0, 108, 699, 492, lawnTone);
  rect(ctx, 14, 119, 671, 425, '#c3b083', 19);
  rect(ctx, 25, 147, 648, 321, fieldTone, 13);
  rect(ctx, 326, 150, 31, 313, '#c3b083', 4);
  rect(ctx, 28, 301, 641, 43, '#c3b083', 5);
  for (let i = 0; i < 176; i++) {
    const gx = 19 + (i * 173 + state.seed % 31) % 663;
    const gy = 123 + (i * 67) % 418;
    disc(ctx, gx, gy, i % 5 ? 1.4 : 3, 0.75, i % 3 ? '#ede0a233' : '#53614035');
  }
  BEDS.forEach((bed, index) => {
    rect(ctx, bed.x - 4, bed.y + 5, 255, 115, '#474a3655', 9);
    rect(ctx, bed.x - 5, bed.y - 4, 255, 116, '#654b36', 8);
    rect(ctx, bed.x - 2, bed.y - 4, 249, 110, '#bc895c', 6);
    rect(ctx, bed.x + 3, bed.y + 1, 239, 104, '#704937', 4);
    for (const offset of [1, 238]) {
      disc(ctx, bed.x + offset, bed.y + 1, 2, 2, '#e3b17c');
      disc(ctx, bed.x + offset, bed.y + 105, 2, 2, '#e3b17c');
    }
    text(ctx, `BED ${String(index + 1).padStart(2, '0')}`, bed.x - 3, bed.y - 14, 10, '#3e4e32');
  });
  const active = state.frozen && state.effect
    ? state.plots.find(plot => plot.x === state.effect.x && plot.y === state.effect.y)
    : nearestPlot(state);
  for (const plot of state.plots) drawPlot(ctx, plot, plot === active);
  drawBuildings(ctx);
}

function drawPlot(ctx, plot, isActive) {
  const { x, y } = plot;
  const left = x - PLOT_WIDTH / 2;
  const top = y - PLOT_HEIGHT / 2;
  if (isActive) rect(ctx, left - 1, top - 1, PLOT_WIDTH + 2, PLOT_HEIGHT + 2, '#ffe6a0', 5);
  rect(ctx, left + 1, top + 1, PLOT_WIDTH - 2, PLOT_HEIGHT - 2, SOIL_BY_MOISTURE[plot.moisture], 4);
  for (let row = -11; row <= 13; row += 8) {
    stroke(ctx, [[x - 29, y + row], [x - 16, y + row - 1], [x + 20, y + row - 1], [x + 29, y + row]], '#e9b08035');
  }
  if (plot.plant) {
    disc(ctx, x, y + 11, 16, 3, '#402d284b');
    drawCrop(ctx, plot.plant.id, stage(plot.plant), x, y + 5, 1.05);
  }
  for (let i = 0; i < 3; i++) {
    const wet = i < plot.moisture;
    disc(ctx, x + 18 + i * 6, y + 16, 2.3, 2.3, wet ? '#aee8e2' : '#2e201c99');
  }
}

function drawGardener(ctx, state) {
  const { x, y, dx, moving } = state.player;
  const face = dx < -0.15 ? -1 : 1;
  const stride = moving ? Math.sin(state.clock * 19) * 4 : 0;
  disc(ctx, x, y + 3, 15, 5, '#3e392c65');
  rect(ctx, x - 8, y - 6 + stride, 6, 10, '#43392f', 2);
  rect(ctx, x + 2, y - 6 - stride, 6, 10, '#43392f', 2);
  rect(ctx, x - 10, y - 22, 20, 19, '#405d55', 5);
  rect(ctx, x - 5, y - 18, 10, 13, '#d49664', 2);
  disc(ctx, x + face * 2, y - 25, 8, 7, '#dba77c');
  disc(ctx, x + face * 5, y - 26, 1.2, 1.2, INK);
  disc(ctx, x, y - 32, 15, 4, '#594937');
  rect(ctx, x - 8, y - 40, 16, 10, '#e3bd75', 4);
  disc(ctx, x, y - 34, 14, 3.5, '#f3d292');
  disc(ctx, x + face * 12, y - 12, 4, 4, '#e6b189');
  if (state.tool === 1) drawWateringCan(ctx, x, y, face);
  else if (state.tool === 0) rect(ctx, x + face * 14 - 4, y - 13, 8, 9, '#f2d598', 2);
  drawActionEffect(ctx, state, x, y, face);
}

function drawWateringCan(ctx, x, y, face) {
  // Sized to stay legible in a contact sheet: teal body, handle arc,
  // long spout ending in a rose, held out in front of the gardener.
  rect(ctx, x + face * 13 - 10, y - 16, 20, 14, '#6fa8b3', 3);
  rect(ctx, x + face * 13 - 10, y - 16, 20, 5, '#8fc3cc', 3);
  stroke(ctx, [[x + face * 4, y - 15], [x + face * 2, y - 22], [x + face * 12, y - 21]], '#6fa8b3', 3);
  stroke(ctx, [[x + face * 21, y - 8], [x + face * 31, y - 16]], '#6fa8b3', 5);
  disc(ctx, x + face * 32, y - 17, 3.4, 2.4, '#55828c', face * 0.6);
}

function drawActionEffect(ctx, state, x, y, face) {
  // Screenshot scenes freeze a watering pose so the droplet arc stays
  // on screen instead of expiring with the 0.85s live effect window.
  if (state.pose?.action === 'water' && state.tool === 1) {
    for (let i = 0; i < 7; i++) {
      const t = (i + 1) / 8;
      droplet(ctx, x + face * 31 + (state.pose.x - x - face * 31) * t + i * 1.3,
        y - 17 + (state.pose.y - y + 17) * t - Math.sin(Math.PI * t) * 14, 3.2, '#a8e0da');
    }
  }
  const effect = state.effect;
  if (!effect || state.clock - effect.start > 0.85) return;
  if (effect.action === 'water') {
    if (state.pose?.action === 'water') return;
    if (state.tool !== 1 || Math.hypot(effect.x - x, effect.y - y) > 100) return;
    for (let i = 0; i < 6; i++) {
      const t = (i + 1) / 7;
      droplet(ctx, x + face * 32 + (effect.x - x - face * 32) * t + i * 1.1,
        y - 17 + (effect.y - y + 17) * t - Math.sin(Math.PI * t) * 12, 2.6, '#b4e3dc');
    }
    return;
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 1.25;
    disc(ctx, effect.x + Math.cos(a) * 13, effect.y - 9 + Math.sin(a) * 8, 2, 2,
      effect.action === 'plant' ? '#f1d59e' : '#ffe298');
  }
}

function drawRail(ctx, state) {
  rect(ctx, 699, 108, 261, 492, '#4c352c');
  rect(ctx, 701, 108, 4, 492, '#8e6147');
  const panels = [
    { top: 140, title: 'SEED POUCH', hint: 'PICK · BUY ▸', counts: state.inventory.seeds, tone: '#f2deb1', band: '#e6c896' },
    { top: 302, title: 'HARVEST BASKET', hint: 'QTY', counts: state.inventory.basket, tone: '#e8d4a7', band: '#ddc394' },
  ];
  for (const panel of panels) {
    const isPouch = panel.title === 'SEED POUCH';
    rect(ctx, 719, panel.top, 218, 145, panel.tone, 6);
    rect(ctx, 719, panel.top, 218, 36, panel.band, 6);
    text(ctx, panel.title, 733, panel.top + 18, 16, INK, { serif: true });
    text(ctx, panel.hint, 921, panel.top + 18, 9, '#705641', { align: 'right' });
    CROP_IDS.forEach((id, row) => {
      const baseline = (isPouch ? SEED_ROWS.y : 341) + row * 26 + 10;
      if (isPouch && state.crop === id) rect(ctx, 726, baseline - 10, 203, 22, '#d4b47f', 4);
      drawCrop(ctx, id, 'mature', 745, baseline + 4, 0.55);
      text(ctx, CROPS[id].name, 764, baseline, 13);
      if (isPouch) text(ctx, `BUY ${seedPrice(id)}c`, 883, baseline, 10, '#705641', { align: 'right' });
      text(ctx, String(panel.counts[id]), 920, baseline, 14, INK, { align: 'right' });
    });
  }
  disc(ctx, 731, 469, 8, 8, '#c08b42');
  disc(ctx, 729, 467, 6, 6, '#f5ca76');
  text(ctx, `${state.inventory.coins} COINS`, 747, 469, 15, CREAM);
  text(ctx, `SCORE ${scoreOf(state)}`, 935, 469, 11, '#dfbb87', { align: 'right' });
  const buttons = [
    { rect: SELL_BUTTON, name: 'Sell basket', key: 'B', color: '#b77e4e' },
    { rect: SLEEP_BUTTON, name: 'Sleep until dawn', key: 'N', color: '#627352' },
  ];
  for (const button of buttons) {
    const { x, y, w, h } = button.rect;
    rect(ctx, x, y + 3, w, h, '#2b251f', 5);
    rect(ctx, x, y, w, h, button.color, 5);
    text(ctx, button.name, x + 12, y + h / 2, 14, CREAM);
    text(ctx, button.key, x + w - 13, y + h / 2, 12, CREAM, { align: 'right' });
  }
}

function drawToolBar(ctx, state) {
  rect(ctx, 0, 566, 699, 34, '#4b4d35');
  TOOLS.forEach((tool, index) => {
    const x = 36 + index * 124;
    const selected = state.tool === index;
    rect(ctx, x, 566, 117, 24, selected ? GOLD : '#68704d', 4);
    text(ctx, `${index + 1}  ${tool}`, x + 9, 579, 12, selected ? INK : CREAM);
  });
  text(ctx, 'WASD  Move   ·   E  Tend   ·   Q  Tool', 675, 579, 12, CREAM, { align: 'right' });
}

function drawSeedPanel(ctx, state) {
  const { x, y, w, h, firstRow, rowHeight } = SEED_PANEL;
  rect(ctx, x + 3, y + 4, w, h, '#382d2566', 7);
  rect(ctx, x, y, w, h, '#fae5b8', 7);
  rect(ctx, x, y, w, 36, '#e4c491', 7);
  text(ctx, 'Seeds', x + 13, y + 18, 17, INK, { serif: true });
  text(ctx, 'PICK · PRICE = BUY', x + w - 13, y + 19, 9, INK, { align: 'right' });
  CROP_IDS.forEach((id, index) => {
    const row = firstRow + index * rowHeight;
    if (state.crop === id) rect(ctx, x + 6, row, w - 12, 21, '#d9bc80', 4);
    drawCrop(ctx, id, 'mature', x + 22, row + 15, 0.48);
    text(ctx, CROPS[id].name, x + 41, row + 11, 12);
    text(ctx, `${CROPS[id].days}d · ${seedPrice(id)}c ea`, x + w - 14, row + 11, 11, INK, { align: 'right' });
  });
}

function drawRain(ctx, state) {
  if (!state.weather[state.date]) return;
  rect(ctx, 0, 108, 699, 448, '#526e782b');
  for (let i = 0; i < 126; i++) {
    const rx = 10 + i * 257 % 680;
    const ry = 124 + ((i * 127 + state.clock * 175) % 416);
    stroke(ctx, [[rx, ry], [rx - 5, ry + 10 + i % 7]], i % 3 ? '#b8e0df77' : '#dcebdcaa');
  }
}

function drawOverlay(ctx, state) {
  const overlay = state.overlay;
  rect(ctx, 0, 108, 699, 447, '#332b2550');
  rect(ctx, 163, 193, 377, 251, '#30291f99', 10);
  rect(ctx, 158, 186, 377, 251, '#735439', 10);
  rect(ctx, 164, 192, 365, 239, '#f5dfaf', 7);
  if (overlay.kind === 'dawn') drawDawnPlaque(ctx, state);
  else drawFestivalPlaque(ctx, state, overlay);
  rect(ctx, 256, 380, 181, 42, '#56674d', 5);
  const buttonLine = overlay.final
    ? `GRADE ${gradeOf(scoreOf(state))} — Play again  ↵`
    : 'Continue  ↵';
  text(ctx, buttonLine, 346, 402, 14, CREAM, { align: 'center' });
}

function drawDawnPlaque(ctx, state) {
  const tomorrow = state.date + 1;
  skyIcon(ctx, 346, 221, state.weather[tomorrow]);
  text(ctx, 'Tomorrow in the garden', 346, 258, 24, INK, { align: 'center', serif: true });
  text(ctx, `${SEASONS[seasonOf(state)]} · Day ${dayOf(state) + 1}`, 346, 292, 16, INK, { align: 'center' });
  text(ctx, state.weather[tomorrow] ? 'Rain will fill the beds.' : 'Sun will shine on the beds.',
    346, 329, 14, INK, { align: 'center' });
}

function drawFestivalPlaque(ctx, state, overlay) {
  const festival = overlay.festival;
  const harvest = overlay.final ? state.inventory.harvested : festival.harvest;
  text(ctx, `${SEASONS[festival.season].toUpperCase()} FESTIVAL`, 346, 217, 11, '#7a593d', { align: 'center' });
  text(ctx, overlay.final ? 'The Season Ledger' : 'Festival results', 346, 244, 25, INK, { align: 'center', serif: true });
  text(ctx, overlay.final ? 'Total harvest' : 'Season harvest', 183, 280, 12);
  CROP_IDS.forEach((id, index) => {
    const x = 303 + index * 54;
    drawCrop(ctx, id, 'mature', x, 278, 0.54);
    text(ctx, `×${harvest[id]}`, x, 298, 11, INK, { align: 'center' });
  });
  const varietyTotal = state.festivals.reduce((sum, item) => sum + item.variety, 0);
  const pumpkinTotal = state.festivals.reduce((sum, item) => sum + item.pumpkins, 0);
  text(ctx, `Coins  ${state.inventory.coins}`, 183, 321, 13);
  text(ctx, `Total variety bonus  +${varietyTotal}`, 183, 343, 13);
  text(ctx, `Total pumpkin bonus  +${pumpkinTotal}`, 183, 365, 13);
  text(ctx, `Score  ${scoreOf(state)}`, 508, 332, 13, INK, { align: 'right' });
}

export function draw(ctx, state) {
  drawHeader(ctx, state);
  drawScenery(ctx, state);
  drawGardener(ctx, state);
  drawRain(ctx, state);
  const harvestFlash = state.message.includes('HARVEST');
  rect(ctx, 172, 497, 341, 34, harvestFlash ? '#4d634c' : '#e3d2a8', 5);
  text(ctx, state.message, 342, 514, 13, harvestFlash ? CREAM : INK, { align: 'center' });
  drawRail(ctx, state);
  drawToolBar(ctx, state);
  if (state.seedPanel) drawSeedPanel(ctx, state);
  if (state.overlay) drawOverlay(ctx, state);
}
