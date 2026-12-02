// crops.js — the catalogue of crops and the rules of growing.
// Four crops, each a trade-off: radish is fast and cheap, tomato pays
// more but drinks deeper (moisture 2+), pumpkin pays most yet needs
// ten days — a full-season commitment — and herb regrows once after
// harvest. stage() names the four growth forms the renderer draws;
// grow() advances a plant one night when its plot is wet enough.
export const CROPS = {
  radish: {
    name: 'Radish', days: 3, price: 4, color: '#d86175', seeds: 20,
  },
  tomato: {
    name: 'Tomato', days: 6, price: 10, color: '#e35942', seeds: 16, moisture: 2,
  },
  pumpkin: {
    name: 'Pumpkin', days: 10, price: 22, color: '#f1a04e', seeds: 12,
  },
  herb: {
    name: 'Herb', days: 4, price: 6, color: '#9fc481', seeds: 16, regrows: true,
  },
};
export const CROP_IDS = Object.keys(CROPS);

// Buying a seed back costs its crop's sale price — a fair swap of
// coins for the exact seed you ran out of, never a markup or a deal.
export const seedPrice = id => CROPS[id].price;

export function stage(plant) {
  if (!plant) return 'empty';
  const { days } = CROPS[plant.id];
  if (plant.age >= days) return 'mature';
  if (plant.age === 0) return 'seed';
  return plant.age < Math.ceil(days / 2) ? 'sprout' : 'growing';
}

export function grow(plot) {
  const plant = plot.plant;
  if (!plant || stage(plant) === 'mature') return;
  const needed = CROPS[plant.id].moisture ?? 1;
  if (plot.moisture >= needed) plant.age += 1;
}
