// crops.js — the crop catalogue and the growth rules.
// One job: what each crop is (days to mature, price, starting seeds,
// moisture need, regrowth) and how a plant ages from seed to mature.
export const CROPS = {
  radish: { name: 'Radish', days: 3, price: 4, color: '#d86175', seeds: 20 },
  tomato: { name: 'Tomato', days: 6, price: 10, color: '#e35942', seeds: 16, moisture: 2 },
  pumpkin: { name: 'Pumpkin', days: 10, price: 22, color: '#f1a04e', seeds: 12 },
  herb: { name: 'Herb', days: 4, price: 6, color: '#9fc481', seeds: 16, regrows: true },
};
export const CROP_IDS = Object.keys(CROPS);

// Restocking a seed costs exactly what the crop sells for: converting
// coins into a specific seed is a fair swap, never a profit or a tax.
export const seedPrice = id => CROPS[id].price;

// Growth stage names drive both the artwork and the harvest check.
export function stage(plant) {
  if (!plant) return 'empty';
  if (plant.age >= CROPS[plant.id].days) return 'mature';
  if (plant.age === 0) return 'seed';
  return plant.age < Math.ceil(CROPS[plant.id].days / 2) ? 'sprout' : 'growing';
}

// One night of growth: a plant ages only when its plot is wet enough
// for that crop (tomatoes are the thirsty ones, needing moisture 2+).
export function grow(plot) {
  if (plot.plant && plot.moisture >= (CROPS[plot.plant.id].moisture ?? 1)
      && stage(plot.plant) !== 'mature') {
    plot.plant.age++;
  }
}
