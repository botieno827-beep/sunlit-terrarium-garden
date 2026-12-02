import {
  buyCompost,
  buySeed,
  createGardenState,
  endDay,
  interactAtPlot,
  sellHarvest,
  startNextDay,
  updateAnimations,
} from './garden.js';
import { renderHud } from './hud.js';
import { bindGardenControls } from './input.js';
import { renderGardenScene } from './renderer.js';
import {
  playCoinSound,
  playEndDayChime,
  playHarvestSound,
  playPlantSound,
  playWaterSound,
} from './audio.js';

const canvas = document.getElementById('gardenCanvas');
const ctx = canvas.getContext('2d');

const els = {
  dayLabel: document.getElementById('dayLabel'),
  weatherLabel: document.getElementById('weatherLabel'),
  coinsValue: document.getElementById('coinsValue'),
  energyValue: document.getElementById('energyValue'),
  calendarStrip: document.getElementById('calendarStrip'),
  statusBar: document.getElementById('statusBar'),
  toolsDock: document.getElementById('toolsDock'),
  seedsDock: document.getElementById('seedsDock'),
  harvestDock: document.getElementById('harvestDock'),
  marketBtn: document.getElementById('marketBtn'),
  endDayBtn: document.getElementById('endDayBtn'),
  marketDrawer: document.getElementById('marketDrawer'),
  marketBody: document.getElementById('marketBody'),
  closeMarketBtn: document.getElementById('closeMarketBtn'),
  dayModal: document.getElementById('dayModal'),
  dayModalCard: document.getElementById('dayModalCard'),
};

const state = createGardenState();

function syncCanvasSize() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(320, Math.floor(rect.width));
  const h = Math.max(240, Math.floor(rect.height));
  if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { width: w, height: h };
}

const handlers = {
  onRefresh() {
    renderHud(state, els, handlers);
  },
  onPlotAction(row, col) {
    const res = interactAtPlot(state, row, col);
    if (res.ok) {
      if (res.action === 'water') playWaterSound();
      else if (res.action === 'plant') playPlantSound();
      else if (res.action === 'harvest') playHarvestSound();
      else if (res.action === 'compost') playPlantSound();
    }
    renderHud(state, els, handlers);
    return res;
  },
  onBuySeed(cropId) {
    if (buySeed(state, cropId, 1)) playCoinSound();
    renderHud(state, els, handlers);
  },
  onBuyCompost() {
    if (buyCompost(state)) playCoinSound();
    renderHud(state, els, handlers);
  },
  onSellHarvest(cropId) {
    const res = sellHarvest(state, cropId);
    if (res.ok) playCoinSound();
    renderHud(state, els, handlers);
    return res;
  },
  onEndDay() {
    if (!state.daySummary) {
      state.marketOpen = false;
      endDay(state);
      playEndDayChime();
      renderHud(state, els, handlers);
    }
  },
  onStartNextDay() {
    startNextDay(state);
    renderHud(state, els, handlers);
  },
  onToggleMarket() {
    if (state.daySummary) return;
    state.marketOpen = !state.marketOpen;
    renderHud(state, els, handlers);
  },
};

bindGardenControls(canvas, state, els, handlers);
renderHud(state, els, handlers);

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;
  updateAnimations(state, dt);
  const { width, height } = syncCanvasSize();
  renderGardenScene(ctx, state, width, height, now / 1000);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// Expose controller for keyboard/mouse playtesting diagnostics
window.__GARDEN__ = { state, handlers };
