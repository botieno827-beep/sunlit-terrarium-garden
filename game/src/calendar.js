export const SEASON_NAME = 'Spring';
export const SEASON_DAYS = 12;

export const WEATHER_TYPES = {
  sunny: {
    id: 'sunny',
    label: 'Warm Sun',
    icon: 'SUN',
    moistureDelta: -24,
    growthBonus: 0,
    tint: 'rgba(255, 224, 152, 0.14)',
  },
  breezy: {
    id: 'breezy',
    label: 'Mild Breeze',
    icon: 'AIR',
    moistureDelta: -16,
    growthBonus: 0,
    tint: 'rgba(210, 240, 232, 0.09)',
  },
  rainy: {
    id: 'rainy',
    label: 'Spring Rain',
    icon: 'RAIN',
    moistureDelta: 46,
    growthBonus: 0,
    tint: 'rgba(130, 178, 224, 0.16)',
  },
  golden: {
    id: 'golden',
    label: 'Golden Sun',
    icon: 'GOLD',
    moistureDelta: -20,
    growthBonus: 0.35,
    tint: 'rgba(255, 206, 108, 0.19)',
  },
};

export const SEASON_SCHEDULE = [
  { day: 1, weather: 'sunny', event: 'Opening Morning', multipliers: {} },
  { day: 2, weather: 'breezy', event: null, multipliers: {} },
  { day: 3, weather: 'sunny', event: null, multipliers: {} },
  { day: 4, weather: 'rainy', event: 'April Showers', multipliers: {} },
  { day: 5, weather: 'golden', event: 'Pollinator Bloom', multipliers: {} },
  { day: 6, weather: 'breezy', event: null, multipliers: {} },
  {
    day: 7,
    weather: 'sunny',
    event: 'Mid-Spring Market Fair',
    multipliers: { sunradish: 1.5, dewmint: 1.5 },
  },
  { day: 8, weather: 'breezy', event: null, multipliers: {} },
  { day: 9, weather: 'sunny', event: null, multipliers: {} },
  { day: 10, weather: 'rainy', event: 'Dewfall Rain', multipliers: {} },
  { day: 11, weather: 'golden', event: 'Rich Loam Sun', multipliers: {} },
  {
    day: 12,
    weather: 'golden',
    event: 'Harvest Festival',
    multipliers: { ember_pumpkin: 1.6, moonbell: 1.5, honeyberry: 1.3 },
  },
];

export function getDayForecast(day) {
  const index = Math.max(0, Math.min(SEASON_SCHEDULE.length - 1, day - 1));
  const entry = SEASON_SCHEDULE[index];
  return {
    ...entry,
    weatherInfo: WEATHER_TYPES[entry.weather],
  };
}

export function getMarketMultiplier(day, cropId) {
  const entry = getDayForecast(day);
  return entry.multipliers[cropId] || 1;
}
