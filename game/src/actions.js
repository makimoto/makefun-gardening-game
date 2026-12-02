// actions.js — what the gardener's hands actually do.
// One job: the three tool actions on a plot (sow with Seeds, water
// with the Watering Can, pick with Hands), plus selling the basket,
// selecting a crop, and buying a single seed back at its sale price.
// Every rule that can refuse an action — late pumpkins, winter
// cutoff, empty pockets, immature crops — is enforced here.
import { DAYS, SEASONS } from './config.js';
import { CROPS, seedPrice, stage } from './crops.js';
import { dayOf } from './calendar.js';
import { sellBasket } from './inventory.js';

export function tend(state, plot) {
  if (state.overlay || !plot) return null;
  const inventory = state.inventory;
  const say = message => { state.message = message; return null; };
  let action;
  if (state.tool === 0) {
    const crop = CROPS[state.crop];
    if (plot.plant) return say('This plot is already planted.');
    if (!inventory.seeds[state.crop]) return say('That seed pocket is empty.');
    if (state.crop === 'pumpkin' && DAYS - dayOf(state) < crop.days) {
      return say('Sow pumpkins by day 4 of a season.');
    }
    if (state.date + crop.days >= DAYS * SEASONS.length) return say('Too late to ripen before winter.');
    inventory.seeds[state.crop]--;
    plot.plant = { id: state.crop, age: 0, regrown: false };
    action = 'plant';
    state.message = crop.name + ' sown. Water to start growth.';
  } else if (state.tool === 1) {
    plot.moisture = Math.min(3, plot.moisture + 2);
    action = 'water';
    state.message = 'Watered · moisture ' + plot.moisture + '/3';
  } else {
    if (stage(plot.plant) !== 'mature') return say('Only mature crops can be picked.');
    const { id, regrown } = plot.plant;
    inventory.basket[id]++;
    inventory.harvested[id]++;
    inventory.seasonal[id]++;
    if (CROPS[id].regrows && !regrown) {
      // Herbs come back once: the plant stays, reset to a young age.
      plot.plant.age = 2;
      plot.plant.regrown = true;
    } else {
      plot.plant = null;
    }
    action = 'harvest';
    state.message = CROPS[id].name.toUpperCase() + ' HARVEST  ·  +1 to basket';
  }
  state.effect = { action, x: plot.x, y: plot.y, start: state.clock };
  return action;
}

export function sell(state) {
  if (state.overlay) return;
  const coins = sellBasket(state.inventory);
  state.message = coins ? 'Market sale  ·  +' + coins + ' coins' : 'The harvest basket is empty.';
}

export function selectCrop(state, id) {
  state.crop = id;
  state.tool = 0;
  const crop = CROPS[id];
  state.message = crop.name + ' selected  ·  ' + crop.days + ' days to mature';
}

export function buySeed(state, id) {
  if (state.overlay) return false;
  const { inventory } = state;
  const price = seedPrice(id);
  const { name } = CROPS[id];
  if (inventory.coins < price) {
    state.message = 'Not enough coins to buy ' + name + ' seeds.';
    return false;
  }
  inventory.coins -= price;
  inventory.seeds[id]++;
  state.message = 'Bought 1 ' + name + ' seed for ' + price + ' coins.';
  return true;
}
