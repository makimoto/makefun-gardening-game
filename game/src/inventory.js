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

export function sellBasket(inventory) {
  let coins = 0;
  for (const id of CROP_IDS) {
    coins += inventory.basket[id] * CROPS[id].price;
    inventory.basket[id] = 0;
  }
  inventory.coins += coins;
  return coins;
}
