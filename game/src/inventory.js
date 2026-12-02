// inventory.js — the seed pouch, the basket, the harvest tallies.
// Four counters per crop track the game's whole economy: seeds on
// hand, produce in the basket, this season's harvest (which the
// festival scores), and the year's harvest (which the final ledger
// shows). sellBasket() is the only way produce becomes coins.
import { CROPS, CROP_IDS } from './crops.js';

export function cropCounts(initial = () => 0) {
  const counts = {};
  for (const id of CROP_IDS) counts[id] = initial(id);
  return counts;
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

export function sellBasket(inventory) {
  let earned = 0;
  for (const id of CROP_IDS) {
    earned += inventory.basket[id] * CROPS[id].price;
    inventory.basket[id] = 0;
  }
  inventory.coins += earned;
  return earned;
}
