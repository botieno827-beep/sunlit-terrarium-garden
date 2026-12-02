export const STAGE_NAMES = ['Seed', 'Sprout', 'Leafy', 'Budding', 'Ripe'];

export const CROP_ORDER = [
  'sunradish',
  'dewmint',
  'honeyberry',
  'moonbell',
  'ember_pumpkin',
];

export const CROPS = {
  sunradish: {
    id: 'sunradish',
    name: 'Sunradish',
    shortName: 'Radish',
    seedCost: 6,
    sellPrice: 16,
    daysToMature: 2,
    regrowDays: 0,
    minMoisture: 22,
    fertilityDrain: 4,
    fertilityGain: 0,
    rainBonus: false,
    accent: '#e04f47',
    leafColor: '#4c9952',
    badge: '2d',
    note: 'Crisp 2-day cash crop. Fast payoff for early coin flow.',
  },
  dewmint: {
    id: 'dewmint',
    name: 'Dewmint',
    shortName: 'Mint',
    seedCost: 10,
    sellPrice: 24,
    daysToMature: 3,
    regrowDays: 0,
    minMoisture: 25,
    fertilityDrain: 0,
    fertilityGain: 18,
    rainBonus: false,
    accent: '#48b89f',
    leafColor: '#3f967f',
    badge: '3d +Soil',
    note: 'Restores +18% soil fertility on harvest; pairs with pumpkins.',
  },
  honeyberry: {
    id: 'honeyberry',
    name: 'Honeyberry',
    shortName: 'Berry',
    seedCost: 18,
    sellPrice: 28,
    daysToMature: 4,
    regrowDays: 2,
    minMoisture: 28,
    fertilityDrain: 6,
    fertilityGain: 0,
    rainBonus: false,
    accent: '#f0a626',
    leafColor: '#3b8245',
    badge: '4d Regrow',
    note: 'Perennial bush: regrows fresh golden berries every 2 days.',
  },
  moonbell: {
    id: 'moonbell',
    name: 'Moonbell',
    shortName: 'Moonbell',
    seedCost: 24,
    sellPrice: 56,
    daysToMature: 5,
    regrowDays: 0,
    minMoisture: 30,
    fertilityDrain: 8,
    fertilityGain: 0,
    rainBonus: true,
    accent: '#8273e8',
    leafColor: '#357463',
    badge: '5d Rain+',
    note: 'Gains +1 bonus growth on Rainy days. Prized at Harvest Fair.',
  },
  ember_pumpkin: {
    id: 'ember_pumpkin',
    name: 'Ember Pumpkin',
    shortName: 'Pumpkin',
    seedCost: 32,
    sellPrice: 88,
    daysToMature: 6,
    regrowDays: 0,
    minMoisture: 32,
    fertilityDrain: 14,
    fertilityGain: 0,
    rainBonus: false,
    accent: '#e87624',
    leafColor: '#457c3a',
    badge: '6d Heirloom',
    note: 'Heirloom prize gourd. Thrives in fertile soil for massive returns.',
  },
};

/**
 * Return discrete visual stage index 0..4 for a planted plot.
 */
export function getCropStage(plot) {
  if (!plot || !plot.cropId) return -1;
  if (plot.harvestReady) return 4;
  const crop = CROPS[plot.cropId];
  const ratio = Math.max(0, Math.min(0.999, plot.growthDays / crop.daysToMature));
  if (ratio < 0.22) return 0;
  if (ratio < 0.48) return 1;
  if (ratio < 0.76) return 2;
  return 3;
}
