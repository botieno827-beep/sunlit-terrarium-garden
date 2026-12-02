import { CROPS, CROP_ORDER } from './crops.js';
import { SEASON_DAYS, getDayForecast, getMarketMultiplier } from './calendar.js';

export const GRID_ROWS = 4;
export const GRID_COLS = 5;
export const MAX_ENERGY = 28;

export function createPlot(row, col) {
  const isCenter = row >= 1 && row <= 2 && col >= 1 && col <= 3;
  return {
    row,
    col,
    moisture: isCenter ? 48 : 34,
    fertility: isCenter ? 76 : 62,
    cropId: null,
    growthDays: 0,
    harvestReady: false,
    wateredToday: false,
  };
}

export function createGardenState() {
  const plots = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      plots.push(createPlot(r, c));
    }
  }

  return {
    day: 1,
    seasonComplete: false,
    coins: 48,
    totalEarned: 0,
    harvestCount: 0,
    energy: MAX_ENERGY,
    maxEnergy: MAX_ENERGY,
    compostCharges: 3,
    selectedTool: 'water',
    marketOpen: false,
    daySummary: null,
    gardener: {
      row: 1,
      col: 2,
      visualX: 2,
      visualY: 1,
      facing: 1,
      swingTimer: 0,
      waterArc: null,
    },
    hoveredPlot: null,
    plots,
    seeds: {
      sunradish: 4,
      dewmint: 3,
      honeyberry: 2,
      moonbell: 1,
      ember_pumpkin: 1,
    },
    harvest: {
      sunradish: 0,
      dewmint: 0,
      honeyberry: 0,
      moonbell: 0,
      ember_pumpkin: 0,
    },
    particles: [],
    floatingTexts: [],
    statusMessage: 'Plant seeds, water beds with your copper can, and harvest by the Harvest Festival!',
  };
}

export function getPlot(state, row, col) {
  if (row < 0 || row >= GRID_ROWS || col < 0 || col >= GRID_COLS) return null;
  return state.plots[row * GRID_COLS + col];
}

export function selectTool(state, toolId) {
  state.selectedTool = toolId;
}

export function moveGardener(state, dRow, dCol) {
  if (state.daySummary) return false;
  const nextRow = Math.max(0, Math.min(GRID_ROWS - 1, state.gardener.row + dRow));
  const nextCol = Math.max(0, Math.min(GRID_COLS - 1, state.gardener.col + dCol));
  if (dCol !== 0) state.gardener.facing = dCol > 0 ? 1 : -1;
  state.gardener.row = nextRow;
  state.gardener.col = nextCol;
  return true;
}

export function addFloatingText(state, row, col, text, color = '#fff7e6') {
  state.floatingTexts.push({
    x: col + 0.5,
    y: row + 0.15,
    text,
    color,
    life: 1.0,
  });
}

export function spawnBurst(state, row, col, color, count = 10, kind = 'spark') {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (i % 2) * 0.25;
    const speed = kind === 'water' ? 0.5 + (i % 3) * 0.35 : 0.6 + (i % 4) * 0.35;
    state.particles.push({
      x: col + 0.5,
      y: row + 0.52,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (kind === 'water' ? 0.9 : 1.1),
      color,
      size: kind === 'water' ? 3.5 : 4,
      life: 0.75 + (i % 3) * 0.12,
      kind,
    });
  }
}

export function waterPlot(state, plot) {
  if (!plot) return { ok: false, reason: 'No bed selected' };
  if (state.energy < 1) {
    state.statusMessage = 'Out of energy for today. Press End Day (E) to rest until morning.';
    return { ok: false, reason: 'No energy' };
  }
  state.energy -= 1;
  plot.moisture = Math.min(100, plot.moisture + 44);
  plot.wateredToday = true;
  state.gardener.swingTimer = 0.45;
  state.gardener.waterArc = { row: plot.row, col: plot.col, timer: 0.55 };
  spawnBurst(state, plot.row, plot.col, '#64c6f7', 12, 'water');
  addFloatingText(state, plot.row, plot.col, '+Water', '#9ee6ff');
  state.statusMessage = `Watered bed (${plot.row + 1},${plot.col + 1}) to ${Math.round(plot.moisture)}% moisture.`;
  return { ok: true, action: 'water' };
}

export function plantSeed(state, plot, cropId) {
  if (!plot || !CROPS[cropId]) return { ok: false };
  if (plot.cropId) {
    state.statusMessage = 'That bed already has a crop growing.';
    return { ok: false };
  }
  if ((state.seeds[cropId] || 0) <= 0) {
    state.statusMessage = `No ${CROPS[cropId].name} seeds left — buy more in the Market (M).`;
    return { ok: false };
  }
  if (state.energy < 1) {
    state.statusMessage = 'Out of energy for today. End the day to rest.';
    return { ok: false };
  }
  state.energy -= 1;
  state.seeds[cropId] -= 1;
  plot.cropId = cropId;
  plot.growthDays = 0;
  plot.harvestReady = false;
  state.gardener.swingTimer = 0.35;
  spawnBurst(state, plot.row, plot.col, '#d4b483', 8, 'soil');
  addFloatingText(state, plot.row, plot.col, `Planted ${CROPS[cropId].shortName}`, '#f4ebd0');
  state.statusMessage = `Planted ${CROPS[cropId].name}. Remember to keep soil moist!`;
  return { ok: true, action: 'plant' };
}

export function harvestPlot(state, plot) {
  if (!plot || !plot.cropId) {
    state.statusMessage = 'Nothing planted in that bed yet.';
    return { ok: false };
  }
  if (!plot.harvestReady) {
    const crop = CROPS[plot.cropId];
    const left = Math.max(1, Math.ceil(crop.daysToMature - plot.growthDays));
    state.statusMessage = `${crop.name} needs ~${left} more watered day(s) to ripen.`;
    return { ok: false };
  }
  if (state.energy < 1) {
    state.statusMessage = 'Out of energy for today. End the day to rest.';
    return { ok: false };
  }
  const crop = CROPS[plot.cropId];
  state.energy -= 1;
  state.harvest[crop.id] = (state.harvest[crop.id] || 0) + 1;
  state.harvestCount += 1;
  if (crop.fertilityGain > 0) {
    plot.fertility = Math.min(100, plot.fertility + crop.fertilityGain);
  } else {
    plot.fertility = Math.max(20, plot.fertility - crop.fertilityDrain);
  }

  if (crop.regrowDays > 0) {
    plot.harvestReady = false;
    plot.growthDays = Math.max(0, crop.daysToMature - crop.regrowDays);
  } else {
    plot.cropId = null;
    plot.growthDays = 0;
    plot.harvestReady = false;
  }

  state.gardener.swingTimer = 0.4;
  spawnBurst(state, plot.row, plot.col, crop.accent, 14, 'spark');
  addFloatingText(state, plot.row, plot.col, `+1 ${crop.shortName}`, '#ffe89c');
  state.statusMessage = `Harvested ${crop.name}! Sell at the Market or save for a Festival bonus.`;
  return { ok: true, action: 'harvest' };
}

export function compostPlot(state, plot) {
  if (!plot) return { ok: false };
  if (state.compostCharges <= 0) {
    state.statusMessage = 'Out of compost! Buy Compost (+28% fertility) in the Market for 12g.';
    return { ok: false };
  }
  state.compostCharges -= 1;
  plot.fertility = Math.min(100, plot.fertility + 28);
  state.gardener.swingTimer = 0.35;
  spawnBurst(state, plot.row, plot.col, '#84d97c', 10, 'spark');
  addFloatingText(state, plot.row, plot.col, '+28% Soil', '#9ef097');
  state.statusMessage = `Enriched bed (${plot.row + 1},${plot.col + 1}) to ${Math.round(plot.fertility)}% fertility.`;
  return { ok: true, action: 'compost' };
}

export function interactAtPlot(state, row, col) {
  if (state.daySummary) return { ok: false };
  state.gardener.row = row;
  state.gardener.col = col;
  const plot = getPlot(state, row, col);
  if (!plot) return { ok: false };

  // Smart convenience: clicking a ready-to-harvest crop with watering can still harvests if harvest tool chosen,
  // or explicit tool match:
  if (state.selectedTool === 'water') {
    return waterPlot(state, plot);
  }
  if (state.selectedTool === 'harvest') {
    return harvestPlot(state, plot);
  }
  if (state.selectedTool === 'compost') {
    return compostPlot(state, plot);
  }
  if (state.selectedTool.startsWith('seed:')) {
    const cropId = state.selectedTool.slice(5);
    return plantSeed(state, plot, cropId);
  }
  return { ok: false };
}

export function buySeed(state, cropId, qty = 1) {
  const crop = CROPS[cropId];
  if (!crop) return false;
  const totalCost = crop.seedCost * qty;
  if (state.coins < totalCost) {
    state.statusMessage = `Need ${totalCost}g for ${crop.name} seeds.`;
    return false;
  }
  state.coins -= totalCost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + qty;
  state.selectedTool = `seed:${cropId}`;
  state.statusMessage = `Bought ${qty}× ${crop.name} seed for ${totalCost}g.`;
  return true;
}

export function buyCompost(state) {
  const cost = 12;
  if (state.coins < cost) {
    state.statusMessage = 'Need 12g for rich garden compost.';
    return false;
  }
  state.coins -= cost;
  state.compostCharges += 2;
  state.selectedTool = 'compost';
  state.statusMessage = 'Bought 2× Compost charges for 12g.';
  return true;
}

export function sellHarvest(state, cropId = null) {
  let gained = 0;
  let soldCount = 0;
  const ids = cropId ? [cropId] : CROP_ORDER;
  for (const id of ids) {
    const count = state.harvest[id] || 0;
    if (count <= 0) continue;
    const mult = getMarketMultiplier(state.day, id);
    const unitPrice = Math.round(CROPS[id].sellPrice * mult);
    gained += count * unitPrice;
    soldCount += count;
    state.harvest[id] = 0;
  }
  if (soldCount === 0) {
    state.statusMessage = 'Your harvest basket is empty.';
    return { ok: false, gained: 0 };
  }
  state.coins += gained;
  state.totalEarned += gained;
  state.statusMessage = `Sold ${soldCount} crop(s) for +${gained}g!`;
  return { ok: true, gained, soldCount };
}

export function endDay(state) {
  if (state.daySummary) return state.daySummary;
  const currentForecast = getDayForecast(state.day);
  const weather = currentForecast.weatherInfo;

  let grownCount = 0;
  let ripenedCount = 0;
  let stalledDry = 0;
  let moistureSum = 0;
  let fertilitySum = 0;

  for (const plot of state.plots) {
    // Apply weather moisture effect overnight
    plot.moisture = Math.max(0, Math.min(100, plot.moisture + weather.moistureDelta));
    plot.wateredToday = weather.id === 'rainy';

    if (plot.cropId && !plot.harvestReady) {
      const crop = CROPS[plot.cropId];
      if (plot.moisture >= crop.minMoisture) {
        let step = 1.0 + weather.growthBonus;
        if (plot.fertility >= 78) step += 0.25;
        if (crop.rainBonus && weather.id === 'rainy') step += 1.0;
        plot.growthDays = Math.min(crop.daysToMature, plot.growthDays + step);
        grownCount += 1;
        if (plot.growthDays >= crop.daysToMature) {
          plot.harvestReady = true;
          ripenedCount += 1;
        }
      } else {
        stalledDry += 1;
      }
    } else if (!plot.cropId) {
      // Resting beds naturally recover slight fertility overnight
      plot.fertility = Math.min(100, plot.fertility + 4);
    }

    moistureSum += plot.moisture;
    fertilitySum += plot.fertility;
  }

  const nextDay = state.day + 1;
  const isSeasonEnd = state.day >= SEASON_DAYS;
  const tomorrow = getDayForecast(Math.min(SEASON_DAYS, nextDay));

  state.daySummary = {
    completedDay: state.day,
    nextDay: isSeasonEnd ? SEASON_DAYS : nextDay,
    isSeasonEnd,
    weatherLabel: weather.label,
    tomorrowWeather: tomorrow.weatherInfo.label,
    tomorrowEvent: tomorrow.event,
    grownCount,
    ripenedCount,
    stalledDry,
    avgMoisture: Math.round(moistureSum / state.plots.length),
    avgFertility: Math.round(fertilitySum / state.plots.length),
    coins: state.coins,
    totalEarned: state.totalEarned,
  };
  return state.daySummary;
}

export function startNextDay(state) {
  if (!state.daySummary) return false;
  if (state.daySummary.isSeasonEnd) {
    state.seasonComplete = true;
    state.daySummary = null;
    state.statusMessage = `Spring complete! Final treasury: ${state.coins}g (${state.harvestCount} harvests).`;
    return true;
  }
  state.day = state.daySummary.nextDay;
  state.energy = state.maxEnergy;
  state.daySummary = null;
  const forecast = getDayForecast(state.day);
  state.statusMessage = forecast.event
    ? `Day ${state.day}: ${forecast.event} (${forecast.weatherInfo.label})!`
    : `Good morning! Day ${state.day} — ${forecast.weatherInfo.label}.`;
  return true;
}

export function updateAnimations(state, dt) {
  // Smooth gardener interpolation
  const lerp = Math.min(1, dt * 12);
  state.gardener.visualX += (state.gardener.col - state.gardener.visualX) * lerp;
  state.gardener.visualY += (state.gardener.row - state.gardener.visualY) * lerp;

  if (state.gardener.swingTimer > 0) {
    state.gardener.swingTimer = Math.max(0, state.gardener.swingTimer - dt);
  }
  if (state.gardener.waterArc) {
    state.gardener.waterArc.timer -= dt;
    if (state.gardener.waterArc.timer <= 0) {
      state.gardener.waterArc = null;
    }
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 2.6 * dt;
    p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }

  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const f = state.floatingTexts[i];
    f.y -= 0.48 * dt;
    f.life -= dt * 0.75;
    if (f.life <= 0) state.floatingTexts.splice(i, 1);
  }
}
