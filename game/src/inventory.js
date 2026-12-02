// inventory.js — seeds, harvest basket and coins.
// One job: hold the four per-crop counters (seed pouch, basket,
// season harvest, lifetime harvest) plus the coin purse, and turn a
// full basket into coins at the market stall.
import { CROPS, CROP_IDS } from './crops.js';

export function cropCounts(initial = () => 0) {
  return Object.fromEntries(CROP_IDS.map(id => [id, initial(id)]));
}

export function makeInventory() {
  return {
    seeds: cropCounts(id => CROPS[id].seeds),
    basket: cropCounts(),
    harvested: cropCounts(),
    seasonal: cropCounts(),
    coins: 0,
  };
}

// Selling empties the basket and returns how many coins it made.
export function sellBasket(inventory) {
  let coins = 0;
  for (const id of CROP_IDS) {
    coins += inventory.basket[id] * CROPS[id].price;
    inventory.basket[id] = 0;
  }
  inventory.coins += coins;
  return coins;
}
