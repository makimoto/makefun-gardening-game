// actions.js — the gardener's three tool actions and market actions.
// Sowing (Seeds), watering (Watering Can) and picking (Hands) all flow
// through tend(); this module also owns selling the basket, selecting
// the current crop, and buying one seed back at exactly its sale
// price. Every refusal rule lives here too: planted plots, empty
// pockets, pumpkins sown too late in a season, crops that cannot
// ripen before winter, and picking anything not yet mature.
import { DAYS, SEASONS } from './config.js';
import { CROPS, seedPrice, stage } from './crops.js';
import { dayOf } from './calendar.js';
import { sellBasket } from './inventory.js';

export function tend(state, plot) {
  if (state.overlay || !plot) return null;
  const { inventory } = state;
  const refuse = message => {
    state.message = message;
    return null;
  };
  let action = null;

  if (state.tool === 0) {
    const crop = CROPS[state.crop];
    if (plot.plant) return refuse('This plot is already planted.');
    if (!inventory.seeds[state.crop]) return refuse('That seed pocket is empty.');
    const tooLateForPumpkin = state.crop === 'pumpkin' && DAYS - dayOf(state) < crop.days;
    if (tooLateForPumpkin) return refuse('Sow pumpkins by day 4 of a season.');
    if (state.date + crop.days >= DAYS * SEASONS.length) {
      return refuse('Too late to ripen before winter.');
    }
    inventory.seeds[state.crop] -= 1;
    plot.plant = { id: state.crop, age: 0, regrown: false };
    action = 'plant';
    state.message = `${crop.name} sown. Water to start growth.`;
  } else if (state.tool === 1) {
    plot.moisture = Math.min(3, plot.moisture + 2);
    action = 'water';
    state.message = `Watered · moisture ${plot.moisture}/3`;
  } else {
    if (stage(plot.plant) !== 'mature') return refuse('Only mature crops can be picked.');
    const { id, regrown } = plot.plant;
    inventory.basket[id] += 1;
    inventory.harvested[id] += 1;
    inventory.seasonal[id] += 1;
    if (CROPS[id].regrows && !regrown) {
      plot.plant.age = 2; // herbs return once, reset to a young plant
      plot.plant.regrown = true;
    } else {
      plot.plant = null;
    }
    action = 'harvest';
    state.message = `${CROPS[id].name.toUpperCase()} HARVEST  ·  +1 to basket`;
  }

  state.effect = { action, x: plot.x, y: plot.y, start: state.clock };
  return action;
}

export function sell(state) {
  if (state.overlay) return;
  const coins = sellBasket(state.inventory);
  state.message = coins
    ? `Market sale  ·  +${coins} coins`
    : 'The harvest basket is empty.';
}

export function selectCrop(state, id) {
  state.crop = id;
  state.tool = 0;
  const crop = CROPS[id];
  state.message = `${crop.name} selected  ·  ${crop.days} days to mature`;
}

export function buySeed(state, id) {
  if (state.overlay) return false;
  const { inventory } = state;
  const price = seedPrice(id);
  const { name } = CROPS[id];
  if (inventory.coins < price) {
    state.message = `Not enough coins to buy ${name} seeds.`;
    return false;
  }
  inventory.coins -= price;
  inventory.seeds[id] += 1;
  state.message = `Bought 1 ${name} seed for ${price} coins.`;
  return true;
}
